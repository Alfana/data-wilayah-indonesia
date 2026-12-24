/// Dart / Flutter — memakai paket http.
/// Tambahkan ke pubspec.yaml:  http: ^1.0.0

import 'dart:convert';
import 'package:http/http.dart' as http;

const base = 'https://alfana.github.io/data-wilayah-indonesia/';

Future<List<dynamic>> _get(String path) async {
  final res = await http.get(Uri.parse('$base$path'));
  if (res.statusCode != 200) {
    throw Exception('$path menjawab HTTP ${res.statusCode}');
  }
  return jsonDecode(utf8.decode(res.bodyBytes)) as List<dynamic>;
}

Future<List<dynamic>> provinces() => _get('api/provinces.json');
Future<List<dynamic>> regencies(String provinceId) =>
    _get('api/regencies/$provinceId.json');
Future<List<dynamic>> districts(String regencyId) =>
    _get('api/districts/$regencyId.json');
Future<List<dynamic>> villages(String districtId) =>
    _get('api/villages/$districtId.json');

Future<void> main() async {
  final daftar = await provinces();
  print('${daftar.length} provinsi');

  final jabar = daftar.firstWhere((p) => p['name'] == 'Jawa Barat');
  final kota = await regencies(jabar['id'] as String);
  print('${jabar['name']}: ${kota.length} kabupaten/kota');
}
