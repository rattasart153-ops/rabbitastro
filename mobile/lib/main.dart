import 'package:flutter/material.dart';
import 'data/app_database.dart';
import 'screens/app_shell.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await AppDatabase.instance.database;
  runApp(const RabbitastroApp());
}

class RabbitastroApp extends StatelessWidget {
  const RabbitastroApp({super.key});
  static const deepPurple = Color(0xFF241637);
  static const royalViolet = Color(0xFF49316B);
  static const champagneGold = Color(0xFFE8C982);
  @override
  Widget build(BuildContext context) {
    final scheme = ColorScheme.fromSeed(seedColor: royalViolet, brightness: Brightness.dark);
    return MaterialApp(
      title: 'Rabbitastro', debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true, colorScheme: scheme, scaffoldBackgroundColor: deepPurple,
        appBarTheme: const AppBarTheme(backgroundColor: deepPurple, foregroundColor: Color(0xFFF7F1E8)),
        cardTheme: CardThemeData(color: const Color(0xFF352A46), elevation: 0,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20),
            side: const BorderSide(color: Color(0x5549306B)))),
        navigationBarTheme: const NavigationBarThemeData(
          backgroundColor: Color(0xFF1C122B), indicatorColor: royalViolet),
        filledButtonTheme: FilledButtonThemeData(style: FilledButton.styleFrom(
          backgroundColor: champagneGold, foregroundColor: deepPurple,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)))),
      ),
      home: const AppShell(),
    );
  }
}
