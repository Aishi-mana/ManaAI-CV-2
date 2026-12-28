/** Imported projects may refer only to bundled cutouts or embedded PNG/WebP data. */
export function validPartImageSource(v:unknown){return typeof v==='string'&&(v===''||/^\.\/companion-room\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.webp$/.test(v)||v.length<=3_000_000&&/^data:image\/(png|webp);base64,[A-Za-z0-9+/]+=*$/.test(v));}
