export const destinationMediaProvider={
 supports(key:string){return key==='destinations/concept-landscape';},
 async read(key:string){if(!this.supports(key))throw new Error('NOT_FOUND');return {mimeType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 600"><title>تصویر مفهومی؛ نمای مقصد واقعی نیست</title><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#d6efe9"/><stop offset="1" stop-color="#fbe5ef"/></linearGradient></defs><path fill="url(#sky)" d="M0 0h1200v600H0z"/><circle cx="280" cy="170" r="70" fill="#f4ce8b"/><path d="M0 440 260 190 510 450 780 170 1200 470v130H0" fill="#80b8ac"/><path d="m0 510 370-220 380 310H0m550 90 420-290 230 190v100" fill="#07594e"/><path d="M510 600q180-170 340-140L690 600" fill="#2bcec6"/></svg>'};}
};
