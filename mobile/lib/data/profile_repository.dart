import 'dart:math';
import 'package:sqflite/sqflite.dart';
import 'app_database.dart';

class ProfileRepository {
  Future<List<Map<String,Object?>>> all() async {
    final db = await AppDatabase.instance.database;
    return db.query('profiles', where: 'deleted_at IS NULL', orderBy: 'is_default DESC, updated_at DESC');
  }
  Future<String> create(String name) async {
    final clean = name.trim();
    if (clean.isEmpty) throw ArgumentError('กรุณาระบุชื่อโปรไฟล์');
    final db = await AppDatabase.instance.database;
    final now = DateTime.now().millisecondsSinceEpoch;
    final id = now.toRadixString(36) + Random.secure().nextInt(1 << 32).toRadixString(36);
    await db.transaction((txn) async {
      final count = Sqflite.firstIntValue(await txn.rawQuery('SELECT COUNT(*) FROM profiles WHERE deleted_at IS NULL')) ?? 0;
      await txn.insert('profiles', {'profile_id':id,'display_name':clean,'is_default':count==0?1:0,'created_at':now,'updated_at':now});
      await txn.insert('game_profiles', {'game_profile_id':'game_$id','profile_id':id,'character_name':clean,'character_data_json':'{}'});
      if (count==0) await txn.insert('app_preferences', {'preference_key':'active_profile_id','preference_value':id,'updated_at':now}, conflictAlgorithm:ConflictAlgorithm.replace);
    });
    return id;
  }
  Future<void> setActive(String id) async {
    final db = await AppDatabase.instance.database;
    final now = DateTime.now().millisecondsSinceEpoch;
    await db.transaction((txn) async {
      await txn.update('profiles', {'is_default':0,'updated_at':now}, where:'is_default=1');
      await txn.update('profiles', {'is_default':1,'updated_at':now}, where:'profile_id=? AND deleted_at IS NULL', whereArgs:[id]);
      await txn.insert('app_preferences', {'preference_key':'active_profile_id','preference_value':id,'updated_at':now}, conflictAlgorithm:ConflictAlgorithm.replace);
    });
  }
  Future<String?> activeId() async {
    final db = await AppDatabase.instance.database;
    final rows = await db.query('app_preferences', columns:['preference_value'], where:'preference_key=?', whereArgs:['active_profile_id'], limit:1);
    if (rows.isNotEmpty) return rows.first['preference_value'] as String?;
    final p = await db.query('profiles', columns:['profile_id'], where:'deleted_at IS NULL', orderBy:'created_at', limit:1);
    return p.isEmpty ? null : p.first['profile_id'] as String;
  }
  Future<void> rename(String id,String name) async {
    if (name.trim().isEmpty) throw ArgumentError('กรุณาระบุชื่อโปรไฟล์');
    final db=await AppDatabase.instance.database;
    await db.update('profiles',{'display_name':name.trim(),'updated_at':DateTime.now().millisecondsSinceEpoch},where:'profile_id=?',whereArgs:[id]);
  }
  Future<void> delete(String id) async {
    final db=await AppDatabase.instance.database;
    await db.transaction((txn) async {
      final rows=await txn.query('profiles',where:'profile_id=?',whereArgs:[id],limit:1);
      if(rows.isEmpty) return;
      final active=rows.first['is_default']==1;
      await txn.delete('profiles',where:'profile_id=?',whereArgs:[id]);
      if(active) {
        final next=await txn.query('profiles',where:'deleted_at IS NULL',orderBy:'created_at',limit:1);
        if(next.isEmpty) {
          await txn.delete('app_preferences',where:'preference_key=?',whereArgs:['active_profile_id']);
        } else {
          final nextId=next.first['profile_id'] as String;
          await txn.update('profiles',{'is_default':1},where:'profile_id=?',whereArgs:[nextId]);
          await txn.insert('app_preferences',{'preference_key':'active_profile_id','preference_value':nextId,'updated_at':DateTime.now().millisecondsSinceEpoch},conflictAlgorithm:ConflictAlgorithm.replace);
        }
      }
    });
  }
}
