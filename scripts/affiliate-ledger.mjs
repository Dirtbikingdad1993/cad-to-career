// Offline only. Store the private JSONL ledger outside the project and build directory.
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";

const allowed = new Set(["autodesk-cj","prusa","bambu-awin","pcbway"]);
const idPattern=/^[A-Za-z0-9_-]{1,64}$/;
export function reconcile(input) {
  const seen=new Set(), sales=new Map(), periods=new Map();
  for (const [index,line] of input.split(/\r?\n/).entries()) {
    if(!line.trim())continue;
    const reject=()=>{throw Error("Invalid or unmatched ledger event at line "+(index+1))};
    let entry;
    try {entry=JSON.parse(line)}catch{reject()}
    if(!entry||Array.isArray(entry)||typeof entry!=="object")reject();
    const {id,partner,day,type,cents,ref}=entry;
    const isRefund=type==="refund";
    if(Object.keys(entry).sort().join(",")!==(isRefund?"cents,day,id,partner,ref,type":"cents,day,id,partner,type"))reject();
    if(!allowed.has(partner)||typeof id!=="string"||!idPattern.test(id)||seen.has(id)
      ||!["referral","commission","refund"].includes(type)
      ||typeof day!=="string"||!/^\d{4}-\d\d-\d\d$/.test(day)||!Number.isFinite(Date.parse(day))
      ||new Date(day).toISOString().slice(0,10)!==day||!Number.isSafeInteger(cents)
      ||(type==="referral"?cents!==0:cents<=0))reject();
    seen.add(id);
    const quarter=day.slice(0,4)+"-Q"+Math.ceil(Number(day.slice(5,7))/3);
    const key=quarter+" "+partner;
    const total=periods.get(key)??{quarter,partner,referrals:0,commissions:0,grossCents:0,refundCents:0,netCents:0};
    if(type==="referral")total.referrals++;
    else if(isRefund){
      const sale=sales.get(ref);
      if(!sale||sale.partner!==partner||day<sale.day||sale.balance<cents)reject();
      sale.balance-=cents;
      total.refundCents+=cents;
    }else{
      sales.set(id,{day,partner,balance:cents});
      total.commissions++;
      total.grossCents+=cents;
    }
    total.netCents=total.grossCents-total.refundCents;
    if(![total.grossCents,total.refundCents,total.netCents].every(Number.isSafeInteger))reject();
    periods.set(key,total);
  }
  return [...periods.keys()].sort().map(k=>periods.get(k));
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const source=process.argv[2];
  if(!source)throw Error("Supply the path to a private USD JSONL ledger");
  console.log(JSON.stringify(reconcile(readFileSync(source,"utf8")),null,2));
}
