export class Sala { constructor(c) { this.c = c; } async fetch() { return new Response("ok"); } }
export default { fetch: () => new Response("Habitat") };
