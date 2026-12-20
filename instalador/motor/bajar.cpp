// Kids & Hero - motor del instalador (v3). Instala el juego directo desde la web de Habitat, sin guardar un zip intermedio:
// hace falta la mitad de disco, y cada parte se verifica (SHA-256) antes de escribirla y otra vez ya en el disco.
//
// Usa los mismos dos archivos que el actualizador (G207): descargas/kh-manifiesto.txt (cada archivo partido en trozos, con su
// hash y su lugar en el zip) y descargas/KidsHero_TrasSusPasos.zip (sin compresión: se piden partes con Range).
// Baja varias partes a la vez, sigue desde donde quedó si se corta internet, la luz o se cierra el instalador, y si justo se
// publica una versión nueva en el medio, sigue con la nueva aprovechando lo que ya bajó.
//
//   bajar.exe --destino <carpeta KidsHero> --avance <archivo> [--padre <pid>] [--base http://...] [--hilos n]
// El avance se escribe como "fase;bajado;bajarTotal;verificado;verificarTotal;codigo" (fase: 0 prepara, 1 baja, 2 verifica,
// 3 listo, 4 error; codigo: 0 bien, 1 sin conexión (reintenta solo), 2 falta espacio, 3 no se puede escribir, 4 lista rota, 5 partes rotas)
#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>
#include <winhttp.h>
#include <bcrypt.h>
#include <shellapi.h>
#include <string>
#include <vector>
#include <set>
#include <map>
#include <unordered_map>
#include <unordered_set>
#include <atomic>
#include <thread>
#include <mutex>
#include <cstdint>
#include <cstdio>
#include <cstdarg>
#include <algorithm>
#pragma comment(lib, "winhttp.lib")
#pragma comment(lib, "bcrypt.lib")
#pragma comment(lib, "shell32.lib")
#pragma comment(lib, "user32.lib")

typedef uint64_t u64;
static std::wstring gHost = L"tsp-assets.galessandrodale-93.workers.dev", gRuta = L"/descargas/"; static INTERNET_PORT gPuerto = 443; static bool gSeguro = true;
static std::wstring gDest, gAv; static DWORD gPadre = 0; static int gHilos = 6;
static std::atomic<u64> gBajado{0}, gBajarTotal{0}, gVer{0}, gVerTotal{0}; static std::atomic<int> gFase{0}, gCod{0}; static std::atomic<bool> gFin{false}, gCambio{false}, gRoto{false};
static FILE* gLog = nullptr; static std::mutex gLm;
static void Log(const char* f, ...) { if (!gLog) return; std::lock_guard<std::mutex> l(gLm); va_list a; va_start(a, f); SYSTEMTIME t; GetLocalTime(&t); fprintf(gLog, "%02d:%02d:%02d ", t.wHour, t.wMinute, t.wSecond); vfprintf(gLog, f, a); fprintf(gLog, "\n"); fflush(gLog); va_end(a); }

// ---------------------------------------------------------------- utilidades
static std::wstring W(const std::string& s) { if (s.empty()) return L""; int n = MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), nullptr, 0); std::wstring w(n, 0); MultiByteToWideChar(CP_UTF8, 0, s.data(), (int)s.size(), &w[0], n); return w; }
static std::wstring Dir(const std::wstring& p) { size_t k = p.find_last_of(L"\\/"); return k == std::wstring::npos ? L"." : p.substr(0, k); }
static bool EsCarpeta(const std::wstring& p) { DWORD a = GetFileAttributesW(p.c_str()); return a != INVALID_FILE_ATTRIBUTES && (a & FILE_ATTRIBUTE_DIRECTORY); }
static void CrearCarpetas(const std::wstring& d) { if (d.empty() || EsCarpeta(d)) return; std::wstring p = Dir(d); if (p != d && p != L".") CrearCarpetas(p); CreateDirectoryW(d.c_str(), nullptr); }
// rutas largas: con el prefijo no hay límite de 260 letras
static std::wstring Largo(const std::wstring& p) { return p.compare(0, 4, L"\\\\?\\") == 0 || p.size() < 3 || p[1] != L':' ? p : L"\\\\?\\" + p; }
static std::wstring RutaDe(const std::string& rel) { std::wstring r = W(rel); for (auto& c : r) if (c == L'/') c = L'\\'; return gDest + L"\\" + r; }
static u64 Tam(const std::wstring& p) { WIN32_FILE_ATTRIBUTE_DATA fa; if (!GetFileAttributesExW(p.c_str(), GetFileExInfoStandard, &fa)) return ~0ull; return ((u64)fa.nFileSizeHigh << 32) | fa.nFileSizeLow; }
static bool LeerTodo(const std::wstring& p, std::string& out) { HANDLE h = CreateFileW(p.c_str(), GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE, nullptr, OPEN_EXISTING, 0, nullptr); if (h == INVALID_HANDLE_VALUE) return false; LARGE_INTEGER z; GetFileSizeEx(h, &z); out.resize((size_t)z.QuadPart); size_t g = 0; DWORD r = 0; while (g < out.size() && ReadFile(h, &out[g], (DWORD)std::min<size_t>(out.size() - g, 1 << 24), &r, nullptr) && r) g += r; CloseHandle(h); out.resize(g); return true; }
static bool EscribirTodo(const std::wstring& p, const std::string& s) { HANDLE h = CreateFileW(p.c_str(), GENERIC_WRITE, 0, nullptr, CREATE_ALWAYS, 0, nullptr); if (h == INVALID_HANDLE_VALUE) return false; DWORD w = 0; BOOL ok = s.empty() || WriteFile(h, s.data(), (DWORD)s.size(), &w, nullptr); CloseHandle(h); return ok && w == s.size(); }
static std::vector<std::string> Partir(const std::string& s, char sep) { std::vector<std::string> v; size_t a = 0; for (;;) { size_t b = s.find(sep, a); v.push_back(s.substr(a, b == std::string::npos ? std::string::npos : b - a)); if (b == std::string::npos) break; a = b + 1; } return v; }

struct Sha { BCRYPT_ALG_HANDLE a = nullptr; Sha() { BCryptOpenAlgorithmProvider(&a, BCRYPT_SHA256_ALGORITHM, nullptr, 0); } ~Sha() { if (a) BCryptCloseAlgorithmProvider(a, 0); }
	std::string Hex(const void* d, size_t n) { BCRYPT_HASH_HANDLE h = nullptr; uint8_t o[32]; BCryptCreateHash(a, &h, nullptr, 0, nullptr, 0, 0); BCryptHashData(h, (PUCHAR)d, (ULONG)n, 0); BCryptFinishHash(h, o, 32, 0); BCryptDestroyHash(h); static const char* x = "0123456789abcdef"; std::string s(40, 0); for (int i = 0; i < 20; ++i) { s[2 * i] = x[o[i] >> 4]; s[2 * i + 1] = x[o[i] & 15]; } return s; } };

// ---------------------------------------------------------------- manifiesto
struct Trozo { u64 off = 0, len = 0, zip = 0; std::string h; };
struct Archivo { std::string rel; u64 size = 0; std::vector<Trozo> t; };
struct Manifiesto { int ver = 0; std::vector<Archivo> a; };
static bool LeerManifiesto(const std::string& txt, Manifiesto& m) {
	m = Manifiesto(); Archivo* c = nullptr; u64 off = 0;
	for (auto ln : Partir(txt, '\n')) { if (!ln.empty() && ln.back() == '\r') ln.pop_back(); if (ln.empty()) continue; auto v = Partir(ln, '\t');
		if (v[0] == "V" && v.size() > 1) m.ver = atoi(v[1].c_str());
		else if (v[0] == "F" && v.size() > 2) { if (v[1].find("..") != std::string::npos || v[1].find(':') != std::string::npos) return false; m.a.push_back(Archivo()); c = &m.a.back(); c->rel = v[1]; c->size = _strtoui64(v[2].c_str(), nullptr, 10); off = 0; }
		else if (v[0] == "C" && v.size() > 3 && c) { Trozo t; t.off = off; t.len = _strtoui64(v[1].c_str(), nullptr, 10); t.h = v[2]; t.zip = _strtoui64(v[3].c_str(), nullptr, 10); off += t.len; c->t.push_back(t); } }
	if (m.ver <= 0 || m.a.empty()) return false;
	for (auto& a : m.a) { u64 s = 0; for (auto& t : a.t) s += t.len; if (s != a.size) return false; }   // llegó cortado
	return true; }

// ---------------------------------------------------------------- red (una conexión por hilo)
struct Red { HINTERNET s = nullptr, c = nullptr;
	bool Abrir() { Cerrar(); s = WinHttpOpen(L"KidsHero-Instalador/3", WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY, WINHTTP_NO_PROXY_NAME, WINHTTP_NO_PROXY_BYPASS, 0); if (!s) s = WinHttpOpen(L"KidsHero-Instalador/3", WINHTTP_ACCESS_TYPE_DEFAULT_PROXY, WINHTTP_NO_PROXY_NAME, WINHTTP_NO_PROXY_BYPASS, 0); if (!s) return false; WinHttpSetTimeouts(s, 15000, 15000, 30000, 45000); c = WinHttpConnect(s, gHost.c_str(), gPuerto, 0); return c != nullptr; }
	void Cerrar() { if (c) WinHttpCloseHandle(c); if (s) WinHttpCloseHandle(s); s = c = nullptr; }
	~Red() { Cerrar(); }
	// devuelve el código HTTP (0 si no hubo conexión); con len > 0 pide una parte y solo vale 206 completo
	int Get(const std::wstring& nombre, u64 from, u64 len, std::string& out) {
		out.clear(); if (!c && !Abrir()) return 0;
		HINTERNET r = WinHttpOpenRequest(c, L"GET", (gRuta + nombre).c_str(), nullptr, WINHTTP_NO_REFERER, WINHTTP_DEFAULT_ACCEPT_TYPES, gSeguro ? WINHTTP_FLAG_SECURE : 0); if (!r) return 0;
		wchar_t hd[160]; if (len) swprintf_s(hd, L"Range: bytes=%llu-%llu\r\n", (unsigned long long)from, (unsigned long long)(from + len - 1)); else wcscpy_s(hd, L"Cache-Control: no-cache\r\n");
		bool ok = WinHttpSendRequest(r, hd, (DWORD)-1L, WINHTTP_NO_REQUEST_DATA, 0, 0, 0) && WinHttpReceiveResponse(r, nullptr);
		DWORD st = 0, sl = sizeof(st); if (ok) WinHttpQueryHeaders(r, WINHTTP_QUERY_STATUS_CODE | WINHTTP_QUERY_FLAG_NUMBER, WINHTTP_HEADER_NAME_BY_INDEX, &st, &sl, WINHTTP_NO_HEADER_INDEX);
		if (ok && st == (len ? 206u : 200u)) { if (len) out.reserve((size_t)len); u64 mio = 0;
			for (;;) { DWORD av = 0; if (gFin || !WinHttpQueryDataAvailable(r, &av)) { ok = false; break; } if (!av) break; size_t o = out.size(); if (len && o + av > len) { ok = false; break; } out.resize(o + av); DWORD rd = 0; if (!WinHttpReadData(r, &out[o], av, &rd)) { ok = false; break; } out.resize(o + rd); if (len) { gBajado += rd; mio += rd; } }
			if (len && out.size() != len) ok = false;
			if (!ok && len) gBajado -= mio; }
		else if (ok) { WinHttpCloseHandle(r); return (int)(st == 200 || st == 206 ? 1 : st); }
		WinHttpCloseHandle(r); if (!ok) { Cerrar(); return 0; } return (int)st; } };

// ---------------------------------------------------------------- avance para la ventana del instalador
static void Avisar() { static std::mutex m; std::lock_guard<std::mutex> l(m); char b[200]; sprintf_s(b, "%d;%llu;%llu;%llu;%llu;%d", (int)gFase, (unsigned long long)std::min<u64>(gBajado, gBajarTotal), (unsigned long long)gBajarTotal, (unsigned long long)std::min<u64>(gVer, gVerTotal), (unsigned long long)gVerTotal, (int)gCod);
	std::wstring t = gAv + L".t"; if (EscribirTodo(t, b)) for (int i = 0; i < 20 && !MoveFileExW(t.c_str(), gAv.c_str(), MOVEFILE_REPLACE_EXISTING); ++i) Sleep(15); }
static int Terminar(int fase, int cod) { gFase = fase; gCod = cod; gFin = true; Sleep(350); Avisar(); Log("fin: fase %d codigo %d", fase, cod); return fase == 3 ? 0 : 10 + cod; }
static void Esperar(int ms) { for (int i = 0; i < ms / 100 && !gFin; ++i) Sleep(100); }

// ---------------------------------------------------------------- bajar
struct Parte { int a; size_t t0, t1; u64 zip, len; };   // trozos seguidos de un archivo
static std::atomic<int> gSinRed{0};
// Baja las partes indicadas con varios hilos. Devuelve false si cambió la versión publicada o algo no tiene arreglo
static bool Bajar(const Manifiesto& m, const std::vector<Parte>& P, const std::vector<int>& Q, HANDLE diario) {
	std::atomic<size_t> sig{0}; std::atomic<bool> mal{false}; std::mutex dm; std::vector<std::thread> H;
	const DWORD ini = GetTickCount();
	for (int n = 0; n < std::min<int>(gHilos, (int)Q.size()); ++n) H.emplace_back([&, n]() {
		Red red; Sha sha; std::string d; HANDLE f = nullptr; int fa = -1;
		// los hilos entran de a uno: las conexiones lentas no arrancan todas juntas
		Esperar(n * 400);
		while (!mal && !gFin) { size_t k = sig++; if (k >= Q.size()) break; const Parte& p = P[Q[k]]; const Archivo& a = m.a[p.a]; int rotas = 0; DWORD esp = 1000; bool hecho = false;
			while (!hecho && !mal && !gFin) {
				int st = red.Get(L"KidsHero_TrasSusPasos.zip", p.zip, p.len, d);
				if (st != 206) { ++gSinRed; gCod = 1; Log("  parte %d: respuesta %d, reintento en %lu ms", Q[k], st, esp); Esperar(esp); esp = std::min<DWORD>(esp * 2, 20000); if (st == 416 || st == 404) { if (++rotas > 4) { gCambio = true; mal = true; } } continue; }
				gCod = 0; bool bien = true; u64 o = 0; for (size_t t = p.t0; t < p.t1 && bien; ++t) { bien = sha.Hex(d.data() + o, (size_t)a.t[t].len) == a.t[t].h; o += a.t[t].len; }
				if (!bien) { gBajado -= p.len; Log("  parte %d: hash distinto (%d)", Q[k], rotas + 1); if (++rotas >= 4) { gCambio = true; mal = true; } else Esperar(1500 * rotas); continue; }
				if (fa != p.a) { if (f) CloseHandle(f); f = CreateFileW(Largo(RutaDe(a.rel)).c_str(), GENERIC_WRITE, FILE_SHARE_READ | FILE_SHARE_WRITE, nullptr, OPEN_EXISTING, 0, nullptr); fa = p.a; if (f == INVALID_HANDLE_VALUE) { f = nullptr; fa = -1; Log("no abre %s (%lu)", a.rel.c_str(), GetLastError()); gRoto = true; mal = true; break; } }
				LARGE_INTEGER li; li.QuadPart = (LONGLONG)a.t[p.t0].off; size_t w = 0; DWORD r = 0; BOOL ok = SetFilePointerEx(f, li, nullptr, FILE_BEGIN); while (ok && w < d.size()) { ok = WriteFile(f, d.data() + w, (DWORD)std::min<size_t>(d.size() - w, 1 << 22), &r, nullptr) && r; w += r; }
				if (!ok) { Log("no escribe %s (%lu)", a.rel.c_str(), GetLastError()); gRoto = true; mal = true; break; }
				if (diario) { std::lock_guard<std::mutex> l(dm); char b[24]; int nb = sprintf_s(b, "%d\n", Q[k]); WriteFile(diario, b, nb, &r, nullptr); }
				hecho = true; } }
		if (f) CloseHandle(f); });
	for (auto& h : H) h.join();
	Log("bajada: %zu partes en %lu s, %s", Q.size(), (GetTickCount() - ini) / 1000, mal ? "cortada" : "completa");
	return !mal && !gFin; }

// Lee todo lo instalado y devuelve las partes que no coinciden
static std::vector<int> Verificar(const Manifiesto& m, const std::vector<Parte>& P, const std::vector<int>& Q) {
	std::atomic<size_t> sig{0}; std::mutex mm; std::vector<int> malas; std::vector<std::thread> H; int n = std::max(1, std::min(4, (int)std::thread::hardware_concurrency() - 1));
	for (int i = 0; i < n; ++i) H.emplace_back([&]() { Sha sha; std::string d; HANDLE f = nullptr; int fa = -1;
		for (;;) { size_t k = sig++; if (k >= Q.size() || gFin) break; const Parte& p = P[Q[k]]; const Archivo& a = m.a[p.a];
			if (fa != p.a) { if (f) CloseHandle(f); f = CreateFileW(Largo(RutaDe(a.rel)).c_str(), GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE, nullptr, OPEN_EXISTING, FILE_FLAG_SEQUENTIAL_SCAN, nullptr); if (f == INVALID_HANDLE_VALUE) f = nullptr; fa = p.a; }
			bool bien = f != nullptr; if (bien) { d.resize((size_t)p.len); LARGE_INTEGER li; li.QuadPart = (LONGLONG)a.t[p.t0].off; SetFilePointerEx(f, li, nullptr, FILE_BEGIN); size_t g = 0; DWORD r = 0; while (g < d.size() && ReadFile(f, &d[g], (DWORD)std::min<size_t>(d.size() - g, 1 << 22), &r, nullptr) && r) g += r; bien = g == d.size();
				u64 o = 0; for (size_t t = p.t0; t < p.t1 && bien; ++t) { bien = sha.Hex(d.data() + o, (size_t)a.t[t].len) == a.t[t].h; o += a.t[t].len; } }
			gVer += p.len; if (!bien) { std::lock_guard<std::mutex> l(mm); malas.push_back(Q[k]); } }
		if (f) CloseHandle(f); });
	for (auto& h : H) h.join();
	std::sort(malas.begin(), malas.end()); return malas; }

// paquetes de una versión vieja que la nueva ya no trae: el juego los cargaría encima
static void SacarSobrantes(const Manifiesto& m) { std::set<std::wstring> van; for (auto& a : m.a) { std::wstring r = RutaDe(a.rel); for (auto& c : r) c = towlower(c); van.insert(r); }
	std::wstring d = gDest + L"\\TrasSusPasos\\Content\\Paks"; WIN32_FIND_DATAW fd; HANDLE h = FindFirstFileW((d + L"\\*").c_str(), &fd); if (h == INVALID_HANDLE_VALUE) return;
	do { if (fd.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY) continue; std::wstring p = d + L"\\" + fd.cFileName, l = p; for (auto& c : l) c = towlower(c); if (!van.count(l)) { DeleteFileW(p.c_str()); Log("saco un paquete viejo"); } } while (FindNextFileW(h, &fd)); FindClose(h); }

static int Instalar() {
	Sha sha; const std::wstring dj = gDest + L"\\instalacion.txt";
	for (int vuelta = 0; vuelta < 5; ++vuelta) {
		gFase = 0; gCambio = false; gBajado = 0; gVer = 0; gVerTotal = 0;
		// 1) la lista de la versión publicada (sin conexión espera y vuelve a probar, hasta 10 minutos)
		Red red; std::string mt; Manifiesto m; DWORD esp = 1000; bool ok = false;
		for (int i = 0; i < 40 && !gFin; ++i) { int st = red.Get(L"kh-manifiesto.txt", 0, 0, mt); if (st == 200 && LeerManifiesto(mt, m)) { ok = true; gCod = 0; break; } gCod = st == 200 ? 4 : 1; Log("lista: respuesta %d", st); Esperar(esp); esp = std::min<DWORD>(esp * 2, 20000); }
		if (!ok) return Terminar(4, gCod ? (int)gCod : 1);
		const std::string firma = "KH3 " + std::to_string(m.ver) + " " + sha.Hex(mt.data(), mt.size());
		// 2) partes de hasta 16 MB (una parte nunca junta dos archivos)
		std::vector<Parte> P; u64 total = 0; for (size_t i = 0; i < m.a.size(); ++i) { auto& t = m.a[i].t; total += m.a[i].size;
			for (size_t k = 0; k < t.size();) { Parte p; p.a = (int)i; p.t0 = k; p.zip = t[k].zip; p.len = 0; while (k < t.size() && t[k].zip == p.zip + p.len && (p.len == 0 || p.len + t[k].len <= (16ull << 20))) { p.len += t[k].len; ++k; } p.t1 = k; P.push_back(p); } }
		// 3) lo que ya está: el diario de esta misma versión, o archivos de antes con el tamaño justo (se verifican al final)
		CrearCarpetas(gDest); std::vector<char> hecha(P.size(), 0); std::string dt; bool sigue = LeerTodo(dj, dt) && dt.compare(0, firma.size(), firma) == 0 && dt.size() > firma.size() && dt[firma.size()] == '\n';
		std::vector<u64> tam(m.a.size()); u64 ocupa = 0; for (size_t i = 0; i < m.a.size(); ++i) { tam[i] = Tam(Largo(RutaDe(m.a[i].rel))); if (tam[i] != ~0ull) ocupa += std::min(tam[i], m.a[i].size); }
		if (sigue) { auto v = Partir(dt, '\n'); for (size_t i = 1; i + 1 < v.size(); ++i) { int k = atoi(v[i].c_str()); if (k >= 0 && k < (int)P.size() && !v[i].empty() && tam[P[k].a] == m.a[P[k].a].size) hecha[k] = 1; } }
		else for (size_t k = 0; k < P.size(); ++k) hecha[k] = tam[P[k].a] == m.a[P[k].a].size;
		u64 falta = 0, ya = 0; for (size_t k = 0; k < P.size(); ++k) (hecha[k] ? ya : falta) += P[k].len;
		Log("version %d: %zu archivos, %zu partes, %llu MB; ya hay %llu MB (%s)", m.ver, m.a.size(), P.size(), (unsigned long long)(total >> 20), (unsigned long long)(ya >> 20), sigue ? "sigue" : "nueva");
		ULARGE_INTEGER libre; if (GetDiskFreeSpaceExW(gDest.c_str(), &libre, nullptr, nullptr) && libre.QuadPart + ocupa < total + (700ull << 20)) { gBajarTotal = total; gBajado = libre.QuadPart; return Terminar(4, 2); }
		// 4) cada archivo en su tamaño final, y el diario
		for (size_t i = 0; i < m.a.size(); ++i) { std::wstring p = Largo(RutaDe(m.a[i].rel)); if (tam[i] == m.a[i].size) continue; CrearCarpetas(Dir(RutaDe(m.a[i].rel))); SetFileAttributesW(p.c_str(), FILE_ATTRIBUTE_NORMAL);
			HANDLE h = CreateFileW(p.c_str(), GENERIC_WRITE, 0, nullptr, OPEN_ALWAYS, 0, nullptr); LARGE_INTEGER li; li.QuadPart = (LONGLONG)m.a[i].size; bool bien = h != INVALID_HANDLE_VALUE && SetFilePointerEx(h, li, nullptr, FILE_BEGIN) && SetEndOfFile(h); DWORD e = GetLastError(); if (h != INVALID_HANDLE_VALUE) CloseHandle(h);
			if (!bien) { Log("no se puede crear %s (%lu)", m.a[i].rel.c_str(), e); return Terminar(4, e == ERROR_DISK_FULL ? 2 : 3); } }
		HANDLE dia = INVALID_HANDLE_VALUE; { std::string s = firma + "\n"; for (size_t k = 0; k < P.size(); ++k) if (hecha[k]) s += std::to_string(k) + "\n"; if (!EscribirTodo(dj, s)) return Terminar(4, 3); dia = CreateFileW(dj.c_str(), FILE_APPEND_DATA, FILE_SHARE_READ, nullptr, OPEN_EXISTING, 0, nullptr); if (dia == INVALID_HANDLE_VALUE) return Terminar(4, 3); }
		// 5) bajar lo que falta
		std::vector<int> Q; for (size_t k = 0; k < P.size(); ++k) if (!hecha[k]) Q.push_back((int)k);
		gBajarTotal = total; gBajado = ya; gFase = 1; bool b = Bajar(m, P, Q, dia);
		// 6) verificar todo en el disco; lo que no coincide se baja de nuevo
		if (b) { std::vector<int> R(P.size()); for (size_t k = 0; k < P.size(); ++k) R[k] = (int)k; gVerTotal = total; gVer = 0; gFase = 2;
			for (int i = 0; i < 4 && b; ++i) { auto malas = Verificar(m, P, R); Log("verificado: %zu partes para rehacer", malas.size()); if (malas.empty() || gFin) break; if (i == 3) { CloseHandle(dia); return Terminar(4, 5); } u64 l = 0; for (int k : malas) l += P[k].len; gVer -= l; gBajado -= std::min<u64>(l, gBajado); gFase = 1; b = Bajar(m, P, malas, nullptr); R = malas; gFase = 2; } }
		CloseHandle(dia); if (gFin) return 9;
		if (gRoto) { ULARGE_INTEGER q; return Terminar(4, GetDiskFreeSpaceExW(gDest.c_str(), &q, nullptr, nullptr) && q.QuadPart < (64ull << 20) ? 2 : 3); }
		if (!b) { Log("cambio la version publicada: empiezo de nuevo con la lista nueva"); continue; }
		SacarSobrantes(m); EscribirTodo(gDest + L"\\actualiza_local.txt", mt); EscribirTodo(gDest + L"\\version.txt", std::to_string(m.ver) + "\n"); DeleteFileW(dj.c_str());
		return Terminar(3, 0); }
	return Terminar(4, 5); }

int WINAPI wWinMain(HINSTANCE, HINSTANCE, PWSTR, int) {
	int n = 0; wchar_t** v = CommandLineToArgvW(GetCommandLineW(), &n);
	for (int i = 1; i + 1 < n; i += 2) { std::wstring a = v[i], b = v[i + 1];
		if (a == L"--destino") gDest = b; else if (a == L"--avance") gAv = b; else if (a == L"--padre") gPadre = wcstoul(b.c_str(), nullptr, 10); else if (a == L"--hilos") gHilos = std::max(1, std::min(16, _wtoi(b.c_str())));
		else if (a == L"--base") { URL_COMPONENTS u{}; u.dwStructSize = sizeof(u); wchar_t h[256] = L"", r[1024] = L""; u.lpszHostName = h; u.dwHostNameLength = 256; u.lpszUrlPath = r; u.dwUrlPathLength = 1024; if (WinHttpCrackUrl(b.c_str(), 0, 0, &u)) { gHost = h; gRuta = r; gPuerto = u.nPort; gSeguro = u.nScheme == INTERNET_SCHEME_HTTPS; } } }
	while (!gDest.empty() && (gDest.back() == L'\\' || gDest.back() == L'/')) gDest.pop_back();
	if (gDest.empty() || gAv.empty()) return 2;
	wchar_t tmp[MAX_PATH]; GetTempPathW(MAX_PATH, tmp); _wfopen_s(&gLog, (std::wstring(tmp) + L"KidsHero-Instalador.log").c_str(), L"ab"); Log("--- instalador v3");
	// la compu no se duerme mientras baja
	SetThreadExecutionState(ES_CONTINUOUS | ES_SYSTEM_REQUIRED);
	HANDLE pa = gPadre ? OpenProcess(SYNCHRONIZE, FALSE, gPadre) : nullptr;
	std::thread av([&]() { while (!gFin) { Avisar(); if (pa && WaitForSingleObject(pa, 0) == WAIT_OBJECT_0) { Log("se cerro el instalador: lo bajado queda guardado"); ExitProcess(9); } Sleep(300); } });
	int r = Instalar(); gFin = true; av.join(); return r; }
