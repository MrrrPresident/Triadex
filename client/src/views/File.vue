<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../api.js';

const billets = ref([]);
const salles = ref([]);
const ressources = ref([]);
const choisi = ref(null);
const priorite = ref('');
const salleId = ref('');
const ressourceId = ref('');
const erreurs = ref({});
const erreur = ref('');
const message = ref('');

async function charger() {
    billets.value = await api('GET', '/billets');
}

onMounted(async () => {
    try {
        await charger();
        salles.value = await api('GET', '/salles');
    } catch (e) {
        erreur.value = e.message;
    }
});

async function choisir(billet) {
    choisi.value = billet;
    priorite.value = billet.priorite ?? '';
    salleId.value = billet.salle_id ?? '';
    ressourceId.value = billet.ressource_id ?? '';
    ressources.value = await api('GET', `/ressources?service=${billet.service_id}`);
}

async function trier() {
    erreurs.value = {};
    erreur.value = '';
    message.value = '';
    try {
        await api('PUT', `/flux/${choisi.value.flux_id}`, { priorite: priorite.value, salleId: salleId.value, ressourceId: ressourceId.value });
        message.value = 'Triage enregistré.';
        await charger();
    } catch (e) {
        if (e.statut === 422) {
            erreurs.value = e.donnees.erreurs;
        } else {
            erreur.value = e.message;
        }
    }
}
</script>
<template>
    <h1>File des billets</h1>
    <p v-if="erreur">{{ erreur }}</p>

    <table>
        <tr>
            <th>Numéro</th>
            <th>Patient</th>
            <th>Service</th>
            <th>Étape</th>
            <th>Priorité</th>
            <th></th>
        </tr>
        <tr v-for="b in billets" :key="b.id">
            <td>{{ b.numero }}</td>
            <td>{{ b.patient }}</td>
            <td>{{ b.service }}</td>
            <td>{{ b.etape }}</td>
            <td>{{ b.priorite }}</td>
            <td><button @click="choisir(b)">Trier</button></td>
        </tr>
    </table>

    <form v-if="choisi" @submit.prevent="trier">
        <h2>Triage de {{ choisi.numero }}</h2>

        <label for="priorite">Priorité</label>
        <select id="priorite" v-model="priorite">
            <option v-for="n in 5" :key="n" :value="n">{{ n }}</option>
        </select>

        <p v-if="erreurs.priorite">{{ erreurs.priorite }}</p>

        <label for="salleId">Salle</label>
        <select id="salleId" v-model="salleId">
            <option v-for="s in salles" :key="s.id" :value="s.id">Pavillon {{ s.pavillon }}, Salle {{ s.numero }}</option>
        </select>

        <p v-if="erreurs.salleId">{{ erreurs.salleId }}</p>

        <label for="ressourceId">Ressource</label>
        <select id="ressourceId" v-model="ressourceId">
            <option v-for="r in ressources" :key="r.id" :value="r.id">{{ r.nom }}</option>
        </select>

        <p v-if="erreurs.ressourceId">{{ erreurs.ressourceId }}</p>

        <button>Enregistrer</button>
        <p v-if="message">{{ message }}</p>
    </form>
</template>