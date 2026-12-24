<!--
  Dropdown wilayah bertingkat untuk Vue 3.

  Tanpa dependensi selain Vue dan tanpa pustaka gaya apa pun.

    <WilayahPicker @change="simpan" />
-->
<script setup>
import { watch } from 'vue';
import { useWilayah } from './useWilayah';

const props = defineProps({
  base: { type: String, default: undefined },
  withVillages: { type: Boolean, default: true },
  idPrefix: { type: String, default: 'wilayah' },
});

const emit = defineEmits(['change']);

const w = useWilayah({ base: props.base, withVillages: props.withVillages });

watch(
  [w.provinceId, w.regencyId, w.districtId, w.villageId],
  () => {
    emit('change', {
      provinceId: w.provinceId.value,
      regencyId: w.regencyId.value,
      districtId: w.districtId.value,
      villageId: w.villageId.value,
      selected: w.selected.value,
      postalCode: w.postalCode.value,
    });
  },
  { deep: false }
);
</script>

<template>
  <div class="wilayah">
    <div class="wilayah-field">
      <label :for="`${idPrefix}-provinsi`">Provinsi</label>
      <select
        :id="`${idPrefix}-provinsi`"
        v-model="w.provinceId.value"
        :disabled="w.provinces.loading.value"
      >
        <option value="">{{ w.provinces.loading.value ? 'Memuat ...' : 'Pilih provinsi' }}</option>
        <option v-for="row in w.provinces.rows.value" :key="row.id" :value="row.id">
          {{ row.name }}
        </option>
      </select>
      <p v-if="w.provinces.error.value" role="alert">
        Gagal memuat provinsi: {{ w.provinces.error.value.message }}
      </p>
    </div>

    <div class="wilayah-field">
      <label :for="`${idPrefix}-kabupaten`">Kabupaten/kota</label>
      <select
        :id="`${idPrefix}-kabupaten`"
        v-model="w.regencyId.value"
        :disabled="!w.provinceId.value || w.regencies.loading.value"
      >
        <option value="">
          {{ w.regencies.loading.value ? 'Memuat ...' : 'Pilih kabupaten/kota' }}
        </option>
        <option v-for="row in w.regencies.rows.value" :key="row.id" :value="row.id">
          {{ row.name }}
        </option>
      </select>
    </div>

    <div class="wilayah-field">
      <label :for="`${idPrefix}-kecamatan`">Kecamatan</label>
      <select
        :id="`${idPrefix}-kecamatan`"
        v-model="w.districtId.value"
        :disabled="!w.regencyId.value || w.districts.loading.value"
      >
        <option value="">{{ w.districts.loading.value ? 'Memuat ...' : 'Pilih kecamatan' }}</option>
        <option v-for="row in w.districts.rows.value" :key="row.id" :value="row.id">
          {{ row.name }}
        </option>
      </select>
    </div>

    <div v-if="withVillages" class="wilayah-field">
      <label :for="`${idPrefix}-desa`">Desa/kelurahan</label>
      <select
        :id="`${idPrefix}-desa`"
        v-model="w.villageId.value"
        :disabled="!w.districtId.value || w.villages.loading.value"
      >
        <option value="">
          {{ w.villages.loading.value ? 'Memuat ...' : 'Pilih desa/kelurahan' }}
        </option>
        <option v-for="row in w.villages.rows.value" :key="row.id" :value="row.id">
          {{ row.name }}
        </option>
      </select>
    </div>

    <p v-if="w.postalCode.value">
      Kode pos: <strong>{{ w.postalCode.value }}</strong>
    </p>
  </div>
</template>
