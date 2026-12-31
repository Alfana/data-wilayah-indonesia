/// Cascading Indonesian area dropdown for Flutter.
/// Dropdown wilayah bertingkat untuk Flutter.
///
/// Only the `http` package is needed. Copy this file into your project.
///
/// ```dart
/// WilayahPicker(
///   onChanged: (pilihan) => debugPrint(pilihan.postalCode ?? '-'),
/// )
///
/// WilayahPicker(labels: WilayahLabels.en)
/// ```
///
/// Interface text follows [WilayahPicker.labels], which defaults to
/// Indonesian because the people filling in an Indonesian address form
/// usually read Indonesian. Area names themselves always stay as published,
/// in Indonesian, whichever labels you pass.
library;

import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;

const String _baseDefault = 'https://alfana.github.io/data-wilayah-indonesia';

/// Teks antarmuka. Pakai [WilayahLabels.en] untuk bahasa Inggris, atau
/// susun sendiri untuk bahasa lain.
@immutable
class WilayahLabels {
  const WilayahLabels({
    required this.province,
    required this.regency,
    required this.district,
    required this.village,
    required this.loading,
    required this.choose,
    required this.failed,
    required this.postalCode,
  });

  final String province;
  final String regency;
  final String district;
  final String village;
  final String loading;

  /// %s diganti nama tingkat wilayah dalam huruf kecil.
  final String choose;
  final String failed;
  final String postalCode;

  static const WilayahLabels id = WilayahLabels(
    province: 'Provinsi',
    regency: 'Kabupaten/kota',
    district: 'Kecamatan',
    village: 'Desa/kelurahan',
    loading: 'Memuat ...',
    choose: 'Pilih %s',
    failed: 'Gagal memuat data wilayah',
    postalCode: 'Kode pos',
  );

  static const WilayahLabels en = WilayahLabels(
    province: 'Province',
    regency: 'Regency/city',
    district: 'District',
    village: 'Village/urban village',
    loading: 'Loading ...',
    choose: 'Select %s',
    failed: 'Could not load area data',
    postalCode: 'Postal code',
  );
}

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
    this.labels = WilayahLabels.id,
  });

  final String? base;
  final bool withVillages;

  /// Teks antarmuka. Bawaannya bahasa Indonesia.
  final WilayahLabels labels;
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
        hint: Text(
          _loading
              ? widget.labels.loading
              : widget.labels.choose.replaceFirst('%s', label.toLowerCase()),
        ),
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
              '${widget.labels.failed}: $_error',
              style: TextStyle(color: Theme.of(context).colorScheme.error),
            ),
          ),
        _dropdown(
          label: widget.labels.province,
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
          label: widget.labels.regency,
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
          label: widget.labels.district,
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
            label: widget.labels.village,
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
            child: Text('${widget.labels.postalCode}: ${_village!.postalCode}'),
          ),
      ],
    );
  }
}
