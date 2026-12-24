import 'package:flutter/material.dart';
import '../data/app_database.dart';
import '../features/astrology/daily_energy_calculator.dart';

class AstrologyPage extends StatefulWidget {
  const AstrologyPage({super.key,required this.profileId});
  final String? profileId;
  @override State<AstrologyPage> createState()=>_AstrologyPageState();
}
class _AstrologyPageState extends State<AstrologyPage> {
  static const gold=Color(0xFFE8C982),lavender=Color(0xFFB9A0D8);
  DateTime? birthDate; TimeOfDay? birthTime; bool unknownTime=true,saving=false,loading=true;
  Map<String,Object?>? saved;
  late DailyEnergyResult energy;
  @override void initState(){super.initState();energy=DailyEnergyCalculator.calculate(DateTime.now());loadBirth();}
  Future<void> loadBirth() async {
    if(widget.profileId==null){if(mounted)setState(()=>loading=false);return;}
    final db=await AppDatabase.instance.database;
    final rows=await db.query('birth_profiles',where:'profile_id=? AND is_primary=1',whereArgs:[widget.profileId],limit:1);
    if(!mounted)return;
    setState((){
      saved=rows.isEmpty?null:rows.first;
      if(saved!=null){
        birthDate=DateTime.tryParse(saved!['birth_date'] as String);
        final t=saved!['birth_time'] as String?;
        if(t!=null){final p=t.split(':');birthTime=TimeOfDay(hour:int.parse(p[0]),minute:int.parse(p[1]));unknownTime=false;}
      }
      loading=false;
    });
  }
  Future<void> chooseDate() async {
    final now=DateTime.now();
    final d=await showDatePicker(context:context,initialDate:birthDate??DateTime(now.year-20,now.month,now.day),firstDate:DateTime(1900),lastDate:now);
    if(d!=null)setState(()=>birthDate=d);
  }
  Future<void> chooseTime() async {
    final t=await showTimePicker(context:context,initialTime:birthTime??const TimeOfDay(hour:12,minute:0));
    if(t!=null)setState(()=>{birthTime=t,unknownTime=false});
  }
  Future<void> saveBirth() async {
    final pid=widget.profileId;
    if(pid==null||birthDate==null){message(pid==null?'กรุณาสร้างโปรไฟล์ก่อน':'กรุณาเลือกวันเดือนปีเกิด');return;}
    setState(()=>saving=true);
    try{
      final db=await AppDatabase.instance.database,now=DateTime.now().millisecondsSinceEpoch,id='birth_${pid}_$now';
      final time=unknownTime||birthTime==null?null:'${birthTime!.hour.toString().padLeft(2,'0')}:${birthTime!.minute.toString().padLeft(2,'0')}';
      await db.transaction((txn)async{
        await txn.update('birth_profiles',{'is_primary':0},where:'profile_id=?',whereArgs:[pid]);
        await txn.insert('birth_profiles',{'birth_profile_id':id,'profile_id':pid,'label':'ดวงกำเนิด','birth_date':birthDate!.toIso8601String().substring(0,10),'birth_time':time,'calendar_type':'gregorian','is_primary':1,'created_at':now});
      });
      if(!mounted)return;
      setState(()=>saved={'birth_date':birthDate!.toIso8601String().substring(0,10),'birth_time':time});
      message('บันทึกข้อมูลดวงกำเนิดแล้ว');
    }catch(e){message('บันทึกไม่สำเร็จ: $e');}
    finally{if(mounted)setState(()=>saving=false);}
  }
  void message(String s)=>ScaffoldMessenger.of(context).showSnackBar(SnackBar(content:Text(s)));
  @override Widget build(BuildContext context)=>LayoutBuilder(builder:(context,c){
    final wide=c.maxWidth>=700;
    return ListView(padding:EdgeInsets.fromLTRB(wide?32:20,18,wide?32:20,30),children:[
      Container(padding:const EdgeInsets.all(22),decoration:BoxDecoration(gradient:const LinearGradient(colors:[Color(0xFF49316B),Color(0xFF352A46)]),borderRadius:BorderRadius.circular(24),border:Border.all(color:gold.withValues(alpha:.45))),child:const Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Text('RABBITASTRO · ASTROLOGY',style:TextStyle(color:gold,letterSpacing:1.4,fontSize:11)),
        SizedBox(height:10),Text('สำรวจจังหวะและรากฐานของตัวตน',style:TextStyle(fontSize:21,fontWeight:FontWeight.w600)),
        SizedBox(height:6),Text('ดวงกำเนิด · Engine · Daily Energy',style:TextStyle(color:lavender))
      ])),
      const SizedBox(height:20),section('พลังงานประจำวัน','DAILY ENERGY'),
      Card(child:Padding(padding:const EdgeInsets.all(18),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        Row(children:[const Expanded(child:Text('พลังงานวันนี้',style:TextStyle(color:lavender))),Text(DateTime.now().toLocal().toString().substring(0,10),style:const TextStyle(color:lavender,fontSize:11))]),
        const SizedBox(height:12),Row(children:[
          Container(width:58,height:58,alignment:Alignment.center,decoration:BoxDecoration(color:const Color(0xFF49316B),borderRadius:BorderRadius.circular(18)),child:Text(energy.symbol,style:const TextStyle(fontSize:29))),
          const SizedBox(width:14),Expanded(child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
            Text('ธาตุ${energy.elementName}',style:const TextStyle(fontSize:23,fontWeight:FontWeight.w600)),
            Text('กระต่ายเลข ${energy.number} · ${energy.dayPowerName}',style:const TextStyle(color:lavender,fontSize:12))
          ]))
        ]),
        const SizedBox(height:14),Text(energy.story,style:const TextStyle(height:1.5)),
        const SizedBox(height:12),info('จุดเด่น',energy.strength),const SizedBox(height:8),info('สิ่งที่ควรระวัง',energy.caution),
        const Divider(height:24,color:Color(0x5549306B)),
        Text('◇ คริสตัลประจำวัน · ${energy.crystalName} (${energy.crystalNumber})',style:const TextStyle(color:gold,fontWeight:FontWeight.w600)),
        const SizedBox(height:6),Text(energy.crystalMeaning,style:const TextStyle(color:lavender,height:1.45)),
        Text('ช่วยส่งเสริม: ${energy.crystalSupport}',style:const TextStyle(fontSize:12,color:lavender,height:1.4)),
        Align(alignment:Alignment.centerRight,child:TextButton(onPressed:()=>setState(()=>energy=DailyEnergyCalculator.calculate(DateTime.now())),child:const Text('อัปเดตพลังงานวันนี้',style:TextStyle(color:gold))))
      ]))),
      const SizedBox(height:22),section('ข้อมูลดวงกำเนิด','NATAL PROFILE'),
      Card(child:Padding(padding:const EdgeInsets.all(18),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
        const Text('ข้อมูลนี้บันทึกแยกตามโปรไฟล์ในเครื่อง',style:TextStyle(color:lavender,fontSize:12)),const SizedBox(height:14),
        Wrap(spacing:10,runSpacing:10,children:[
          SizedBox(width:wide?270:double.infinity,child:OutlinedButton.icon(onPressed:loading?null:chooseDate,icon:const Icon(Icons.calendar_month,color:gold),label:Text(birthDate==null?'เลือกวันเดือนปีเกิด':MaterialLocalizations.of(context).formatMediumDate(birthDate!)))),
          SizedBox(width:wide?220:double.infinity,child:OutlinedButton.icon(onPressed:loading||unknownTime?null:chooseTime,icon:const Icon(Icons.schedule,color:gold),label:Text(birthTime==null?'เลือกเวลาเกิด (ไม่บังคับ)':birthTime!.format(context))))
        ]),
        CheckboxListTile(contentPadding:EdgeInsets.zero,value:unknownTime,onChanged:(v)=>setState(()=>{unknownTime=v??true,if(unknownTime)birthTime=null}),title:const Text('ไม่ทราบเวลาเกิด / ข้ามเวลาเกิด',style:TextStyle(fontSize:13)),activeColor:gold,checkColor:const Color(0xFF241637),controlAffinity:ListTileControlAffinity.leading),
        SizedBox(width:double.infinity,child:FilledButton.icon(onPressed:saving||loading?null:saveBirth,icon:saving?const SizedBox(width:16,height:16,child:CircularProgressIndicator(strokeWidth:2)):const Icon(Icons.save_outlined),label:const Text('บันทึกข้อมูลดวงกำเนิด'))),
        const SizedBox(height:6),const Text('ไม่ต้องระบุสถานที่เกิด · เวลาเกิดเป็นข้อมูลเสริม',style:TextStyle(color:lavender,fontSize:11))
      ]))),
      if(saved!=null)Card(child:ListTile(leading:const Icon(Icons.bookmark_added_outlined,color:gold),title:const Text('มีข้อมูลดวงกำเนิดบันทึกไว้แล้ว'),subtitle:Text('${saved!['birth_date']} · ${saved!['birth_time']??'ไม่ระบุเวลาเกิด'}',style:const TextStyle(color:lavender)))),
      Card(child:Padding(padding:const EdgeInsets.all(16),child:const Text('ขั้นต่อไป: เชื่อม Engine 1, 3, 4, 6 และ RHD จากสูตรต้นฉบับ โดยไม่เปลี่ยนสูตรคำนวณ',style:TextStyle(color:lavender,height:1.5))))
    ]);
  });
  Widget section(String title,String sub)=>Row(crossAxisAlignment:CrossAxisAlignment.end,children:[Expanded(child:Text(title,style:const TextStyle(fontSize:18,fontWeight:FontWeight.w600))),Text(sub,style:const TextStyle(fontSize:9,letterSpacing:1.2,color:lavender))]);
  Widget info(String title,String value)=>Row(crossAxisAlignment:CrossAxisAlignment.start,children:[const Icon(Icons.auto_awesome,size:16,color:gold),const SizedBox(width:8),Expanded(child:Text('$title: $value',style:const TextStyle(height:1.45,fontSize:13)))]);
}