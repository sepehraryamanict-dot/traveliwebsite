export function discoverBrowserSpecs(directory:string):string[];
export function partitionBrowserSpecs(files:string[],size?:number):string[][];

export function partitionBrowserRunners(files:string[]):Array<{runner:string|null;files:string[]}>;
