<!--
  Cascading Indonesian area dropdown for Vue 3.
  Dropdown wilayah bertingkat untuk Vue 3.

  No dependency besides Vue and no styling library.

    <WilayahPicker @change="save" />
    <WilayahPicker lang="en" />
    <WilayahPicker :labels="{ province: 'State' }" />

  Interface text follows `lang`, which defaults to Indonesian because the
  people filling in an Indonesian address form usually read Indonesian. Area
  names themselves always stay as published, in Indonesian, whatever `lang`
  says. Pass `labels` to override any individual string.
-->
<script>
// Diletakkan di blok <script> biasa karena <script setup> tidak boleh
// meng-export apa pun selain komponennya sendiri.
export const LABELS = {
  id: {
    province: 'Provinsi',
    regency: 'Kabupaten/kota',
    district: 'Kecamatan',
    village: 'Desa/kelurahan',
    loading: 'Memuat ...',
    chooseProvince: 'Pilih provinsi',
    chooseRegency: 'Pilih kabupaten/kota',
    chooseDistrict: 'Pilih kecamatan',
    chooseVillage: 'Pilih desa/kelurahan',
    failedProvince: 'Gagal memuat provinsi',
    postalCode: 'Kode pos',
  },
  en: {
    province: 'Province',
    regency: 'Regency/city',
    district: 'District',
    village: 'Village/urban village',
    loading: 'Loading ...',
    chooseProvince: 'Select a province',
    chooseRegency: 'Select a regency or city',
    chooseDistrict: 'Select a district',
    chooseVillage: 'Select a village',
    failedProvince: 'Could not load provinces',
    postalCode: 'Postal code',
  },
};
</script>

<script setup>
import { computed, watch } from 'vue';
import { useWilayah } from './useWilayah';

const props = defineProps({
  base: { type: String, default: undefined },
  withVillages: { type: Boolean, default: true },
  idPrefix: { type: String, default: 'wilayah' },
  lang: { type: String, default: 'id' },
  labels: { type: Object, default: () => ({}) },
});

const t = computed(() => ({ ...(LABELS[props.lang] ?? LABELS.id), ...props.labels }));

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
      <label :for="`${idPrefix}-provinsi`">{{ t.province }}</label>
      <select
        :id="`${idPrefix}-provinsi`"
        v-model="w.provinceId.value"
        :disabled="w.provinces.loading.value"
      >
        <option value="">{{ w.provinces.loading.value ? t.loading : t.chooseProvince }}</option>
        <option v-for="row in w.provinces.rows.value" :key="row.id" :value="row.id">
          {{ row.name }}
        </option>
      </select>
      <p v-if="w.provinces.error.value" role="alert">
        {{ t.failedProvince }}: {{ w.provinces.error.value.message }}
      </p>
    </div>

    <div class="wilayah-field">
      <label :for="`${idPrefix}-kabupaten`">{{ t.regency }}</label>
      <select
        :id="`${idPrefix}-kabupaten`"
        v-model="w.regencyId.value"
        :disabled="!w.provinceId.value || w.regencies.loading.value"
      >
        <option value="">
          {{ w.regencies.loading.value ? t.loading : t.chooseRegency }}
        </option>
        <option v-for="row in w.regencies.rows.value" :key="row.id" :value="row.id">
          {{ row.name }}
        </option>
      </select>
    </div>

    <div class="wilayah-field">
      <label :for="`${idPrefix}-kecamatan`">{{ t.district }}</label>
      <select
        :id="`${idPrefix}-kecamatan`"
        v-model="w.districtId.value"
        :disabled="!w.regencyId.value || w.districts.loading.value"
      >
        <option value="">{{ w.districts.loading.value ? t.loading : t.chooseDistrict }}</option>
        <option v-for="row in w.districts.rows.value" :key="row.id" :value="row.id">
          {{ row.name }}
        </option>
      </select>
    </div>

    <div v-if="withVillages" class="wilayah-field">
      <label :for="`${idPrefix}-desa`">{{ t.village }}</label>
      <select
        :id="`${idPrefix}-desa`"
        v-model="w.villageId.value"
        :disabled="!w.districtId.value || w.villages.loading.value"
      >
        <option value="">
          {{ w.villages.loading.value ? t.loading : t.chooseVillage }}
        </option>
        <option v-for="row in w.villages.rows.value" :key="row.id" :value="row.id">
          {{ row.name }}
        </option>
      </select>
    </div>

    <p v-if="w.postalCode.value">
      {{ t.postalCode }}: <strong>{{ w.postalCode.value }}</strong>
    </p>
  </div>
</template>
