declare module "node:sqlite" {
  export type SQLInputValue = null | number | bigint | string | Uint8Array;
  export class DatabaseSync {
    constructor(path:string,options?:{timeout?:number});
    exec(sql:string):void;
    prepare(sql:string):{
      run(...params:SQLInputValue[]):{changes:number|bigint;lastInsertRowid:number|bigint};
      get(...params:SQLInputValue[]):Record<string,unknown>|undefined;
      all(...params:SQLInputValue[]):Record<string,unknown>[];
    };
    close():void;
  }
}
