import 'package:flutter/material.dart';
import '../data/profile_repository.dart';
import 'astrology_page.dart';
import 'home_page.dart';
import 'profile_page.dart';

class AppShell extends StatefulWidget {
  const AppShell({super.key});
  @override State<AppShell> createState()=>_AppShellState();
}
class _AppShellState extends State<AppShell> {
  int index=0; String profileName='ยังไม่มีโปรไฟล์'; String? profileId; bool loading=true;
  final repo=ProfileRepository();
  static const labels=['Home','Astrology','Gaming','Oracle','Journey'];
  static const icons=[Icons.home_rounded,Icons.auto_awesome,Icons.explore_rounded,Icons.style_rounded,Icons.timeline_rounded];
  @override void initState(){super.initState();refresh();}
  Future<void> refresh() async {
    final id=await repo.activeId(),rows=await repo.all();
    if(!mounted)return;
    final found=rows.where((r)=>r['profile_id']==id);
    setState(()=>{profileId=id,profileName=found.isEmpty?'ยังไม่มีโปรไฟล์':found.first['display_name'] as String,loading=false});
  }
  @override Widget build(BuildContext context){
    if(loading)return const Scaffold(body:Center(child:CircularProgressIndicator()));
    final pages=<Widget>[
      HomePage(profileName:profileName),
      AstrologyPage(key:ValueKey(profileId),profileId:profileId),
      const FeaturePage(title:'Gaming',detail:'Adventure · Character · Skill Tree',icon:Icons.explore_rounded),
      const FeaturePage(title:'Oracle',detail:'Moona Seer · Oracle cards',icon:Icons.style_rounded),
      const FeaturePage(title:'Journey',detail:'บันทึกการเดินทางและความสำเร็จ',icon:Icons.timeline_rounded)
    ];
    return Scaffold(
      appBar:AppBar(title:const Text('Rabbitastro',style:TextStyle(fontWeight:FontWeight.w400,letterSpacing:.2)),actions:[
        IconButton(tooltip:'จัดการโปรไฟล์',onPressed:()async{await Navigator.push(context,MaterialPageRoute(builder:(_)=>const ProfilePage()));await refresh();},icon:const Icon(Icons.account_circle_outlined,color:Color(0xFFE8C982),size:29)),
        const SizedBox(width:8)
      ]),
      body:IndexedStack(index:index,children:pages),
      bottomNavigationBar:NavigationBar(height:78,selectedIndex:index,onDestinationSelected:(v)=>setState(()=>index=v),labelBehavior:NavigationDestinationLabelBehavior.alwaysShow,destinations:List.generate(5,(i)=>NavigationDestination(icon:Icon(icons[i]),selectedIcon:Icon(icons[i],color:const Color(0xFFF7F1E8)),label:labels[i])))
    );
  }
}
class FeaturePage extends StatelessWidget {
  const FeaturePage({super.key,required this.title,required this.detail,required this.icon});
  final String title,detail; final IconData icon;
  @override Widget build(BuildContext context)=>LayoutBuilder(builder:(context,c){
    final compact=c.maxWidth<600;
    return Center(child:ConstrainedBox(constraints:BoxConstraints(maxWidth:compact?460:560),child:Padding(padding:EdgeInsets.all(compact?24:40),child:Card(child:Padding(padding:EdgeInsets.symmetric(horizontal:compact?24:42,vertical:compact?32:44),child:Column(mainAxisSize:MainAxisSize.min,children:[
      Icon(icon,size:58,color:const Color(0xFFE8C982)),const SizedBox(height:18),
      Text(title,style:Theme.of(context).textTheme.headlineMedium,textAlign:TextAlign.center),const SizedBox(height:8),
      Text(detail,textAlign:TextAlign.center,style:const TextStyle(color:Color(0xFFB9A0D8))),const SizedBox(height:18),
      const Text('กำลังเตรียมระบบสำหรับรุ่นถัดไป',textAlign:TextAlign.center)
    ]))))));
  });
}