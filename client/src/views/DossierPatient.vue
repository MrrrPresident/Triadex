<script setup>
import { ref, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import { api } from '../api.js';

const route = useRoute();
const dossier = ref(null);
const erreur = ref('');

onMounted(async () => {
    try {
        dossier.value = await api('GET', `/patients/${route.params.id}/dossier`);
    } catch (e) {
        erreur.value = e.message;
    }
});
</script>

<template>
    <RouterLink to="/file">← Retour à la file</RouterLink>
    <p v-if="erreur">{{ erreur }}</p>

    <section v-if="dossier">
        <h1>Dossier n° {{ dossier.numero }}</h1>
        <p><strong>Allergies :</strong> {{ dossier.allergies || `Aucune information` }}</p>
        <p><strong>Médicaments :</strong> {{ dossier.medicaments || `Aucune information` }}</p>
        <p><strong>Antécédents :</strong> {{ dossier.antecedents || `Aucune information` }}</p>

        <h2>Visites archivées</h2>
        <p v-if="dossier.billets.length === 0">Aucune visite archivée.</p>
        <ul>
            <li v-for="b in dossier.billets" :key="b.id">{{ b.cree_le }} — {{ b.symptomes }}</li>
        </ul>
    </section>
</template>