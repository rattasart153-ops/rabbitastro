import 'package:flutter/material.dart';
import '../data/profile_repository.dart';
import 'home_page.dart';
import 'profile_page.dart';

class AppShell extends StatefulWidget {
  const AppShell({super.key});
  @override State<AppShell> createState()=>_AppShellState();
}
class _AppShellState extends State<AppShell> {
  int index=0; String profileName='ยังไม่มีโปรไฟล์'; bool loading=true;
  final repo=ProfileRepository();
  static const labels=['Home','Astrology','Gaming','Oracle','Journey'];
  static const icons=[Icons.home_rounded,Icons.auto_awesome,Icons.explore_rounded,Icons.style_rounded,Icons.timeline_rounded];
  @override void initState(){super.initState();refresh();}
  Future<void> refresh() async {
    final id=await repo.activeId(); final rows=await repo.all();
    if(!mounted)return;
    final found=rows.where((r)=>r['profile_id']==id);
    setState(() { profileName = found.isEmpty ? 'ยังไม่มีโปรไฟล์' : found.first['display_name'] as String; loading = false; });
  }
  @override Widget build(BuildContext context){
    if(loading)return const Scaffold(body:Center(child:CircularProgressIndicator()));
    final pages=<Widget>[
      HomePage(profileName:profileName),
      const FeaturePage(title:'Astrology',detail:'ดวงกำเนิด · Engine · Daily Energy',icon:Icons.auto_awesome),
      const FeaturePage(title:'Gaming',detail:'Adventure · Character · Skill Tree',icon:Icons.explore),
      const FeaturePage(title:'Oracle',detail:'Moona Seer · Oracle cards',icon:Icons.style),
      const FeaturePage(title:'Journey',detail:'บันทึกการเดินทางและความสำเร็จ',icon:Icons.timeline),
    ];
    return Scaffold(
      appBar:AppBar(title:const Text('Rabbitastro'),actions:[IconButton(onPressed:()async{await Navigator.push(context,MaterialPageRoute(builder:(_)=>const ProfilePage()));await refresh();},icon:const Icon(Icons.account_circle_outlined,color:Color(0xFFE8C982))),const SizedBox(width:8)]),
      body:IndexedStack(index:index,children:pages),
      bottomNavigationBar:NavigationBar(selectedIndex:index,onDestinationSelected:(v)=>setState(()=>index=v),destinations:List.generate(5,(i)=>NavigationDestination(icon:Icon(icons[i]),label:labels[i]))),
    );
  }
}
class FeaturePage extends StatelessWidget {
  const FeaturePage({super.key,required this.title,required this.detail,required this.icon});
  final String title,detail; final IconData icon;
  @override Widget build(BuildContext context)=>Center(child:Padding(padding:const EdgeInsets.all(24),child:Card(child:Padding(padding:const EdgeInsets.all(28),child:Column(mainAxisSize:MainAxisSize.min,children:[Icon(icon,size:54,color:const Color(0xFFE8C982)),const SizedBox(height:18),Text(title,style:Theme.of(context).textTheme.headlineMedium),const SizedBox(height:8),Text(detail,textAlign:TextAlign.center,style:const TextStyle(color:Color(0xFFB9A0D8))),const SizedBox(height:18),const Text('กำลังเตรียมระบบสำหรับรุ่นถัดไป')])))));
}
