/// Dropdown wilayah bertingkat untuk Flutter.
///
/// Hanya memerlukan paket `http`. Salin berkas ini ke proyek Anda.
///
/// ```dart
/// WilayahPicker(
///   onChanged: (pilihan) => debugPrint(pilihan.postalCode ?? '-'),
/// )
/// ```
library;

import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

const String _baseDefault = 'https://alfana.github.io/data-wilayah-indonesia';

/// Satu baris wilayah apa pun tingkatnya.
@immutable
class Wilayah {
  const Wilayah({required this.id, required this.code, required this.name, this.postalCode});

  final String id;
  final String code;
  final String name;

  /// Hanya terisi pada desa dan kelurahan.
  final String? postalCode;

  factory Wilayah.fromJson(Map<String, dynamic> json) => Wilayah(
        id: json['id'] as String,
        code: json['code'] as String,
        name: json['name'] as String,
        postalCode: json['postal_code'] as String?,
      );

  @override
  bool operator ==(Object other) => other is Wilayah && other.id == id;

  @override
  int get hashCode => id.hashCode;

  @override
  String toString() => '$name ($code)';
}

/// Isi yang dilaporkan setiap kali pilihan berubah.
@immutable
class PilihanWilayah {
  const PilihanWilayah({this.province, this.regency, this.district, this.village});

  final Wilayah? province;
  final Wilayah? regency;
  final Wilayah? district;
  final Wilayah? village;

  String? get postalCode => village?.postalCode;

  /// Benar bila seluruh tingkat sudah dipilih.
  bool get isComplete => province != null && regency != null && district != null && village != null;
}

/// Pengambil data dengan singgahan sederhana di memori.
class WilayahApi {
  WilayahApi({String? base, http.Client? client})
      : base = (base ?? _baseDefault).replaceAll(RegExp(r'/$'), ''),
        _client = client ?? http.Client();

  final String base;
  final http.Client _client;
  final Map<String, List<Wilayah>> _cache = {};

  Future<List<Wilayah>> _get(String path) async {
    final cached = _cache[path];
    if (cached != null) return cached;

    final res = await _client.get(Uri.parse('$base/$path'));
    if (res.statusCode != 200) {
      throw HttpException('$base/$path menjawab HTTP ${res.statusCode}');
    }

    // utf8.decode dipakai agar nama berhuruf khusus tidak rusak.
    final decoded = jsonDecode(utf8.decode(res.bodyBytes)) as List<dynamic>;
    final rows = decoded.map((e) => Wilayah.fromJson(e as Map<String, dynamic>)).toList();
    return _cache[path] = rows;
  }

  Future<List<Wilayah>> provinces() => _get('api/provinces.json');

  Future<List<Wilayah>> regencies(String provinceId) => _get('api/regencies/$provinceId.json');

  Future<List<Wilayah>> districts(String regencyId) => _get('api/districts/$regencyId.json');

  Future<List<Wilayah>> villages(String districtId) => _get('api/villages/$districtId.json');

  void dispose() => _client.close();
}

class HttpException implements Exception {
  const HttpException(this.message);

  final String message;

  @override
  String toString() => message;
}

class WilayahPicker extends StatefulWidget {
  const WilayahPicker({
    super.key,
    this.base,
    this.withVillages = true,
    this.onChanged,
    this.api,
  });

  final String? base;
  final bool withVillages;
  final ValueChanged<PilihanWilayah>? onChanged;

  /// Boleh diisi sendiri untuk pengujian.
  final WilayahApi? api;

  @override
  State<WilayahPicker> createState() => _WilayahPickerState();
}

class _WilayahPickerState extends State<WilayahPicker> {
  late final WilayahApi _api = widget.api ?? WilayahApi(base: widget.base);
  late final bool _apiMilikSendiri = widget.api == null;

  List<Wilayah> _provinces = [];
  List<Wilayah> _regencies = [];
  List<Wilayah> _districts = [];
  List<Wilayah> _villages = [];

  Wilayah? _province;
  Wilayah? _regency;
  Wilayah? _district;
  Wilayah? _village;

  bool _loading = true;
  Object? _error;

  /// Penanda permintaan terakhir. Jawaban yang datang terlambat diabaikan,
  /// supaya tidak menimpa pilihan yang lebih baru.
  int _permintaan = 0;

  @override
  void initState() {
    super.initState();
    _muat(() => _api.provinces(), (rows) => _provinces = rows);
  }

  @override
  void dispose() {
    if (_apiMilikSendiri) _api.dispose();
    super.dispose();
  }

  Future<void> _muat(
    Future<List<Wilayah>> Function() ambil,
    void Function(List<Wilayah>) simpan,
  ) async {
    final nomor = ++_permintaan;
    setState(() {
      _loading = true;
      _error = null;
    });

    try {
      final rows = await ambil();
      if (!mounted || nomor != _permintaan) return;
      setState(() {
        simpan(rows);
        _loading = false;
      });
    } catch (err) {
      if (!mounted || nomor != _permintaan) return;
      setState(() {
        _error = err;
        _loading = false;
      });
    }
  }

  void _lapor() {
    widget.onChanged?.call(PilihanWilayah(
      province: _province,
      regency: _regency,
      district: _district,
      village: _village,
    ));
  }

  Widget _dropdown({
    required String label,
    required List<Wilayah> rows,
    required Wilayah? value,
    required bool enabled,
    required ValueChanged<Wilayah?> onChanged,
  }) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: DropdownButtonFormField<Wilayah>(
        initialValue: value,
        isExpanded: true,
        decoration: InputDecoration(
          labelText: label,
          border: const OutlineInputBorder(),
        ),
        hint: Text(_loading ? 'Memuat ...' : 'Pilih ${label.toLowerCase()}'),
        items: rows
            .map((row) => DropdownMenuItem(value: row, child: Text(row.name)))
            .toList(growable: false),
        onChanged: enabled && rows.isNotEmpty ? onChanged : null,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (_error != null)
          Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: Text(
              'Gagal memuat data wilayah: $_error',
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
          ),
        _dropdown(
          label: 'Provinsi',
          rows: _provinces,
          value: _province,
          enabled: true,
          onChanged: (pilihan) {
            setState(() {
              _province = pilihan;
              _regency = null;
              _district = null;
              _village = null;
              _regencies = [];
              _districts = [];
              _villages = [];
            });
            _lapor();
            if (pilihan != null) {
              _muat(() => _api.regencies(pilihan.id), (rows) => _regencies = rows);
            }
          },
        ),
        _dropdown(
          label: 'Kabupaten/kota',
          rows: _regencies,
          value: _regency,
          enabled: _province != null,
          onChanged: (pilihan) {
            setState(() {
              _regency = pilihan;
              _district = null;
              _village = null;
              _districts = [];
              _villages = [];
            });
            _lapor();
            if (pilihan != null) {
              _muat(() => _api.districts(pilihan.id), (rows) => _districts = rows);
            }
          },
        ),
        _dropdown(
          label: 'Kecamatan',
          rows: _districts,
          value: _district,
          enabled: _regency != null,
          onChanged: (pilihan) {
            setState(() {
              _district = pilihan;
              _village = null;
              _villages = [];
            });
            _lapor();
            if (pilihan != null && widget.withVillages) {
              _muat(() => _api.villages(pilihan.id), (rows) => _villages = rows);
            }
          },
        ),
        if (widget.withVillages)
          _dropdown(
            label: 'Desa/kelurahan',
            rows: _villages,
            value: _village,
            enabled: _district != null,
            onChanged: (pilihan) {
              setState(() => _village = pilihan);
              _lapor();
            },
          ),
        if (_village?.postalCode != null)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Text('Kode pos: ${_village!.postalCode}'),
          ),
      ],
    );
  }
}
