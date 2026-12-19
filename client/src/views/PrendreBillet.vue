<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../api.js';

const services = ref([]);
const serviceId = ref('');
const symptomes = ref('');
const numero = ref('');
const erreurs = ref({});
const erreur = ref('');

onMounted(async () => {
    services.value = await api('GET', '/services');
});

async function envoyer() {
    erreurs.value = {};
    erreur.value = '';
    try {
        const reponse = await api('POST', '/billets', { symptomes: symptomes.value, serviceId: serviceId.value });
        numero.value = reponse.numero;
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
    <form @submit.prevent="envoyer">
        <label for="service">Service</label>
        <select id="service" v-model="serviceId">
            <option v-for="s in services" :key="s.id" :value="s.id">{{ s.nom }}</option>
        </select>
        <p v-if="erreurs.serviceId">{{ erreurs.serviceId }}</p>

        <label for="symptomes">Symptômes</label>
        <textarea id="symptomes" v-model="symptomes" placeholder="Veuillez précisez vos symptômes..."></textarea>
        <p v-if="erreurs.symptomes">{{ erreurs.symptomes }}</p>

        <button>Prendre un billet</button>
        <p v-if="erreur">{{ erreur }}</p>
    </form>

    <p v-if="numero">Votre numéro : <strong>{{ numero }}</strong></p>
</template>