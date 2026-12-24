import 'package:flutter/material.dart';
class HomePage extends StatelessWidget {
  const HomePage({super.key,required this.profileName});
  final String profileName;
  @override Widget build(BuildContext context)=>ListView(padding:const EdgeInsets.fromLTRB(20,12,20,28),children:[
    Container(padding:const EdgeInsets.all(22),decoration:BoxDecoration(gradient:const LinearGradient(colors:[Color(0xFF49316B),Color(0xFF352A46)]),borderRadius:BorderRadius.circular(24),border:Border.all(color:const Color(0x66E8C982))),child:Column(crossAxisAlignment:CrossAxisAlignment.start,children:[
      const Text('A LITTLE MAGIC, EVERY DAY',style:TextStyle(letterSpacing:1.4,color:Color(0xFFE8C982),fontSize:11)),
      const SizedBox(height:12),Text('ยินดีต้อนรับ, $profileName',style:const TextStyle(fontSize:23,fontWeight:FontWeight.bold)),
      const SizedBox(height:8),const Text('พื้นที่สำหรับสำรวจตัวตน เรื่องราว และเส้นทางของคุณ',style:TextStyle(color:Color(0xFFB9A0D8))),
    ])),
    const SizedBox(height:22),const Text('Your universe',style:TextStyle(fontSize:19,fontWeight:FontWeight.bold)),const SizedBox(height:12),
    const _Tile(icon:Icons.auto_awesome,title:'Astrology',detail:'ดวงกำเนิด · Engine · Daily Energy'),
    const _Tile(icon:Icons.explore_rounded,title:'Gaming',detail:'Adventure · Character · Skill Tree'),
    const _Tile(icon:Icons.style_rounded,title:'Moona Seer',detail:'Oracle cards · Daily reflection'),
    const _Tile(icon:Icons.timeline_rounded,title:'Journey',detail:'บันทึกการเดินทางและความสำเร็จ'),
  ]);
}
class _Tile extends StatelessWidget {
  const _Tile({required this.icon,required this.title,required this.detail});
  final IconData icon;final String title,detail;
  @override Widget build(BuildContext context)=>Card(margin:const EdgeInsets.only(bottom:10),child:ListTile(contentPadding:const EdgeInsets.symmetric(horizontal:18,vertical:8),leading:CircleAvatar(backgroundColor:const Color(0xFF49316B),child:Icon(icon,color:const Color(0xFFE8C982))),title:Text(title,style:const TextStyle(fontWeight:FontWeight.w600)),subtitle:Text(detail,style:const TextStyle(color:Color(0xFFB9A0D8))),trailing:const Icon(Icons.chevron_right,color:Color(0xFFE8C982))));
}
