import 'package:path/path.dart' as p;
import 'package:sqflite/sqflite.dart';

class AppDatabase {
  AppDatabase._();
  static final instance = AppDatabase._();
  static const schemaVersion = 1;
  Database? _db;
  Future<Database> get database async {
    if (_db != null) return _db!;
    final root = await getDatabasesPath();
    _db = await openDatabase(p.join(root, 'rabbitastro_local.db'),
      version: schemaVersion,
      onConfigure: (db) async => db.execute('PRAGMA foreign_keys = ON'),
      onCreate: (db, version) async {
        final statements = <String>[
          'CREATE TABLE profiles(profile_id TEXT PRIMARY KEY, display_name TEXT NOT NULL, avatar_key TEXT NOT NULL DEFAULT "moona", is_default INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, deleted_at INTEGER)',
          'CREATE UNIQUE INDEX one_default_profile ON profiles(is_default) WHERE is_default=1 AND deleted_at IS NULL',
          'CREATE TABLE app_preferences(preference_key TEXT PRIMARY KEY, preference_value TEXT, updated_at INTEGER NOT NULL)',
          'CREATE TABLE birth_profiles(birth_profile_id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(profile_id) ON DELETE CASCADE, label TEXT NOT NULL DEFAULT "ดวงกำเนิด", birth_date TEXT NOT NULL, birth_time TEXT, calendar_type TEXT NOT NULL DEFAULT "gregorian", is_primary INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)',
          'CREATE TABLE astrology_results(result_id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(profile_id) ON DELETE CASCADE, birth_profile_id TEXT, engine_code TEXT NOT NULL, formula_version TEXT NOT NULL, input_snapshot_json TEXT NOT NULL, result_json TEXT NOT NULL, summary_text TEXT, calculated_at INTEGER NOT NULL)',
          'CREATE TABLE daily_energy(energy_id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(profile_id) ON DELETE CASCADE, local_date TEXT NOT NULL, timezone_id TEXT NOT NULL, element_code TEXT NOT NULL, energy_value REAL, auspicious_timing_json TEXT, effect_json TEXT, formula_version TEXT NOT NULL, result_json TEXT NOT NULL, calculated_at INTEGER NOT NULL, UNIQUE(profile_id,local_date))',
          'CREATE TABLE rhd_results(rhd_result_id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(profile_id) ON DELETE CASCADE, birth_profile_id TEXT, input_snapshot_json TEXT NOT NULL, result_json TEXT NOT NULL, formula_version TEXT NOT NULL, calculated_at INTEGER NOT NULL)',
          'CREATE TABLE game_profiles(game_profile_id TEXT PRIMARY KEY, profile_id TEXT NOT NULL UNIQUE REFERENCES profiles(profile_id) ON DELETE CASCADE, character_name TEXT, character_data_json TEXT NOT NULL DEFAULT "{}", level INTEGER NOT NULL DEFAULT 1, exp INTEGER NOT NULL DEFAULT 0, current_chapter INTEGER NOT NULL DEFAULT 1, current_episode INTEGER NOT NULL DEFAULT 1)',
          'CREATE TABLE game_saves(save_id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(profile_id) ON DELETE CASCADE, slot_number INTEGER NOT NULL, save_version INTEGER NOT NULL DEFAULT 1, save_data_json TEXT NOT NULL, updated_at INTEGER NOT NULL, UNIQUE(profile_id,slot_number))',
          'CREATE TABLE game_events(event_id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(profile_id) ON DELETE CASCADE, game_event_code TEXT NOT NULL, payload_json TEXT NOT NULL DEFAULT "{}", choice_code TEXT, outcome_json TEXT, completed_at INTEGER)',
          'CREATE TABLE game_inventory(inventory_id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(profile_id) ON DELETE CASCADE, item_code TEXT NOT NULL, quantity INTEGER NOT NULL DEFAULT 1, state_json TEXT NOT NULL DEFAULT "{}", UNIQUE(profile_id,item_code))',
          'CREATE TABLE game_skills(skill_id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(profile_id) ON DELETE CASCADE, skill_code TEXT NOT NULL, skill_level INTEGER NOT NULL DEFAULT 0, is_unlocked INTEGER NOT NULL DEFAULT 0, unlocked_at INTEGER, UNIQUE(profile_id,skill_code))',
          'CREATE TABLE oracle_decks(deck_id TEXT PRIMARY KEY, deck_code TEXT NOT NULL UNIQUE, title TEXT NOT NULL, description TEXT)',
          'CREATE TABLE oracle_cards(card_id TEXT PRIMARY KEY, deck_id TEXT NOT NULL REFERENCES oracle_decks(deck_id) ON DELETE CASCADE, card_code TEXT NOT NULL, title TEXT NOT NULL, meaning_json TEXT NOT NULL DEFAULT "{}", UNIQUE(deck_id,card_code))',
          'CREATE TABLE oracle_history(draw_id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(profile_id) ON DELETE CASCADE, deck_id TEXT, card_id TEXT, question TEXT, interpretation_json TEXT NOT NULL DEFAULT "{}", drawn_at INTEGER NOT NULL)',
          'CREATE TABLE journey_records(journey_id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(profile_id) ON DELETE CASCADE, record_type TEXT NOT NULL, title TEXT NOT NULL, detail_json TEXT NOT NULL DEFAULT "{}", created_at INTEGER NOT NULL)',
          'CREATE TABLE achievements(achievement_id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(profile_id) ON DELETE CASCADE, achievement_code TEXT NOT NULL, unlocked_at INTEGER, progress_json TEXT NOT NULL DEFAULT "{}", UNIQUE(profile_id,achievement_code))',
          'CREATE TABLE backup_history(backup_id TEXT PRIMARY KEY, backup_type TEXT NOT NULL, file_name TEXT, status TEXT NOT NULL, created_at INTEGER NOT NULL, details_json TEXT NOT NULL DEFAULT "{}")',
          'CREATE TABLE schema_migrations(version INTEGER PRIMARY KEY, applied_at INTEGER NOT NULL, description TEXT NOT NULL)'
        ];
        for (final sql in statements) { await db.execute(sql); }
        await db.insert('schema_migrations', {
          'version': 1, 'applied_at': DateTime.now().millisecondsSinceEpoch,
          'description': 'Initial Rabbitastro local schema'});
      });
    return _db!;
  }
}
