<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../api.js';

const services = ref([]);
const serviceId = ref('');
const symptomes = ref('');
const numero = ref('');
const erreurs = ref({});
const erreur = ref('');
const billetId = ref(null);
const annule = ref(false);

onMounted(async () => {
    services.value = await api('GET', '/services');
    try {
        const billet = await api('GET', '/billets/mien');
        numero.value = billet.numero;
        billetId.value = billet.id;
        annule.value = billet.statut === 'annule';
    } catch (e) {
        if (e.statut !== 404) {
            erreur.value = e.message;
        }
    }
});

async function envoyer() {
    erreurs.value = {};
    erreur.value = '';
    try {
        const reponse = await api('POST', '/billets', { symptomes: symptomes.value, serviceId: serviceId.value });
        numero.value = reponse.numero;
        billetId.value = reponse.id;
        annule.value = false;
    } catch (e) {
        if (e.statut === 422) {
            erreurs.value = e.donnees.erreurs;
        } else {
            erreur.value = e.message;
        }
    }
}

async function annuler() {
    if (!confirm(`Annuler le billet ${numero.value} ?`)) return;
    erreur.value = '';
    try {
        await api('DELETE', `/billets/${billetId.value}`);
        annule.value = true;
    } catch (e) {
        erreur.value = e.message;
    }
}

async function recuperer() {
    erreurs.value = {};
    erreur.value = '';
    try {
        await api('PATCH', `/billets/${billetId.value}/recuperer`);
        annule.value = false;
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
        <p v-if="erreurs.serviceId" class="erreur">{{ erreurs.serviceId }}</p>

        <label for="symptomes">Symptômes</label>
        <textarea id="symptomes" v-model="symptomes" placeholder="Veuillez préciser vos symptômes…"></textarea>
        <p v-if="erreurs.symptomes" class="erreur">{{ erreurs.symptomes }}</p>
        <p v-if="erreurs.billet" class="erreur">{{ erreurs.billet }}</p>

        <button>Prendre un billet</button>
        <p v-if="erreur" class="erreur">{{ erreur }}</p>
    </form>

    <section v-if="numero">
        <template v-if="!annule">
            <p>Votre numéro : <strong>{{ numero }}</strong></p>
            <button type="button" @click="annuler">Annuler mon billet</button>
        </template>
        <template v-else>
            <p>Billet annulé. Vous avez 24 h pour le récupérer.</p>
            <button type="button" @click="recuperer">Récupérer mon billet</button>
        </template>
    </section>
</template>