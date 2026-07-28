import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/api-auth";

export async function GET(req: NextRequest) {
  const db = await getDb();
  const { searchParams } = new URL(req.url);
  const customerId = searchParams.get("customerId")||"";
  const id = searchParams.get("id")||"";
  const all = searchParams.get("all");

  if (id) { const r = db.prepare("SELECT e.*, c.name as customer_name FROM emr_records e LEFT JOIN customers c ON e.customer_id=c.id WHERE e.id = ?").get(id) as any;
    if (r) return NextResponse.json({...r,visitType:r.visit_type,formulaType:r.formula_type,dosageDays:r.dosage_days,chiefComplaint:r.chief_complaint,chestDiscomfort:r.chest_discomfort,bowelMovement:r.bowel_movement,sleepEmotion:r.sleep_emotion,dietText:r.diet_text,tonguePhotos:r.tongue_photos,labReports:r.lab_reports});
    return NextResponse.json({}); }
  if (customerId) { const rows = db.prepare("SELECT e.*, c.name as customer_name FROM emr_records e LEFT JOIN customers c ON e.customer_id=c.id WHERE e.customer_id = ? ORDER BY e.created_at DESC").all(customerId) as any[];
    return NextResponse.json(rows.map(r=>({...r,visitType:r.visit_type,formulaType:r.formula_type,dosageDays:r.dosage_days,chiefComplaint:r.chief_complaint,chestDiscomfort:r.chest_discomfort,bowelMovement:r.bowel_movement,sleepEmotion:r.sleep_emotion,dietText:r.diet_text,tonguePhotos:r.tongue_photos,labReports:r.lab_reports}))); }
  if (all==="1") { const rows = db.prepare("SELECT e.*, c.name as customer_name FROM emr_records e LEFT JOIN customers c ON e.customer_id=c.id ORDER BY e.created_at DESC").all() as any[];
    return NextResponse.json(rows.map(r=>({...r,visitType:r.visit_type,formulaType:r.formula_type,dosageDays:r.dosage_days,chiefComplaint:r.chief_complaint,chestDiscomfort:r.chest_discomfort,bowelMovement:r.bowel_movement,sleepEmotion:r.sleep_emotion,dietText:r.diet_text,tonguePhotos:r.tongue_photos,labReports:r.lab_reports}))); }
  return NextResponse.json([]);
}

export async function POST(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser(); if (!user.id) return NextResponse.json({error:"未登录"},{status:401});
  const body = await req.json();
  const id = "emr" + Date.now().toString(36) + Math.random().toString(36).slice(2,6);
  db.prepare(`INSERT INTO emr_records (id, customer_id, order_id, gender, age, phone, visit_type, height, weight, formula_type, dosage_days, sections, tongue_photos, lab_reports)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, body.customerId, body.orderId||"", body.gender||"", body.age||0, body.phone||"", body.visitType||"复诊",
      body.height||0, body.weight||0, body.formulaType||"", body.dosageDays||0, body.sections||"[]", body.tonguePhotos||"", body.labReports||"");
  return NextResponse.json({success:true,id});
}

export async function PUT(req: NextRequest) {
  const db = await getDb();
  const user = await getCurrentUser(); if (!user.id) return NextResponse.json({error:"未登录"},{status:401});
  const body = await req.json();
  const fieldMap:Record<string,string> = {gender:"gender",age:"age",phone:"phone",visitType:"visit_type",height:"height",weight:"weight",formulaType:"formula_type",dosageDays:"dosage_days",sections:"sections",tonguePhotos:"tongue_photos",labReports:"lab_reports"};
  const sets=[]; const params:any[]=[];
  for (const [jsonKey,dbKey] of Object.entries(fieldMap)) { if (body[jsonKey]!==undefined) { sets.push(dbKey+"=?"); params.push(body[jsonKey]); } }
  if (sets.length===0) return NextResponse.json({error:"no fields"},{status:400});
  params.push(body.id); sets.push("updated_at=datetime('now')");
  db.prepare(`UPDATE emr_records SET ${sets.join(",")} WHERE id=?`).run(...params);
  return NextResponse.json({success:true});
}
