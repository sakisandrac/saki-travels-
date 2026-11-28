export type Owner = 'Me' | 'Partner' | 'Child' | 'Shared';
export type Kind = 'packing' | 'tasks';
export type Item = {id:string;name:string;category:string;owner:Owner;quantity:number;location:string;notes:string;done:boolean;kind:Kind};
export type TemplateItem = Omit<Item,'id'|'done'>;
export const owners:Owner[]=['Me','Partner','Child','Shared'];
export const locations=['Not assigned','Purse','Carry-on','Checked luggage','Wear on plane'];
export type StoredItem = Item & {version:number;deletedAt:string|null};
