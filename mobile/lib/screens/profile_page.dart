import 'package:flutter/material.dart';
import '../data/profile_repository.dart';
class ProfilePage extends StatefulWidget { const ProfilePage({super.key}); @override State<ProfilePage> createState()=>_ProfilePageState(); }
class _ProfilePageState extends State<ProfilePage>{
  final repo=ProfileRepository();List<Map<String,Object?>> profiles=[];String? active;bool busy=true;
  @override void initState(){super.initState();refresh();}
  Future<void> refresh()async{final p=await repo.all();final a=await repo.activeId();if(!mounted)return;setState(() { profiles = p; active = a; busy = false; });}
  Future<void> edit({String? id,String? initial})async{
    final c=TextEditingController(text:initial??'');
    final name=await showDialog<String>(context:context,builder:(ctx)=>AlertDialog(title:Text(id==null?'สร้างโปรไฟล์':'แก้ไขชื่อโปรไฟล์'),content:TextField(controller:c,autofocus:true,maxLength:40,decoration:const InputDecoration(labelText:'ชื่อโปรไฟล์')),actions:[TextButton(onPressed:()=>Navigator.pop(ctx),child:const Text('ยกเลิก')),FilledButton(onPressed:()=>Navigator.pop(ctx,c.text),child:const Text('บันทึก'))]));
    c.dispose();if(name==null||name.trim().isEmpty)return;
    if(id==null){await repo.create(name);}else{await repo.rename(id,name);}await refresh();
  }
  Future<void> remove(String id,String name)async{
    final ok=await showDialog<bool>(context:context,builder:(ctx)=>AlertDialog(title:const Text('ลบโปรไฟล์?'),content:Text('ข้อมูลของ "$name" และข้อมูลที่ผูกกับโปรไฟล์นี้จะถูกลบถาวร'),actions:[TextButton(onPressed:()=>Navigator.pop(ctx,false),child:const Text('ยกเลิก')),FilledButton(onPressed:()=>Navigator.pop(ctx,true),child:const Text('ลบโปรไฟล์'))]));
    if(ok==true){await repo.delete(id);await refresh();}
  }
  @override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:const Text('โปรไฟล์ของฉัน')),floatingActionButton:FloatingActionButton.extended(onPressed:()=>edit(),icon:const Icon(Icons.add),label:const Text('เพิ่มโปรไฟล์')),body:busy?const Center(child:CircularProgressIndicator()):profiles.isEmpty?Center(child:FilledButton(onPressed:()=>edit(),child:const Text('สร้างโปรไฟล์'))):ListView(padding:const EdgeInsets.all(16),children:profiles.map((p){
    final id=p['profile_id'] as String;final name=p['display_name'] as String;final selected=id==active;
    return Card(child:ListTile(leading:const CircleAvatar(backgroundColor:Color(0xFF49316B),child:Icon(Icons.person,color:Color(0xFFE8C982))),title:Text(name),subtitle:Text(selected?'โปรไฟล์ที่กำลังใช้งาน':'แตะเพื่อสลับโปรไฟล์'),onTap:()async{await repo.setActive(id);await refresh();},trailing:PopupMenuButton<String>(onSelected:(v){if(v=='edit')edit(id:id,initial:name);if(v=='delete')remove(id,name);},itemBuilder:(_)=>const[PopupMenuItem(value:'edit',child:Text('แก้ไขชื่อ')),PopupMenuItem(value:'delete',child:Text('ลบโปรไฟล์'))])));
  }).toList()));
}
