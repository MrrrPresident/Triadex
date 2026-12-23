<script setup>
import { ref, onMounted } from 'vue';
import { api } from '../api.js';

const utilisateur = JSON.parse(localStorage.getItem('utilisateur'));
const dossier = ref(null);
const lier = ref(false);
const numero = ref('');
const allergies = ref('');
const medicaments = ref('');
const antecedents = ref('');
const erreurs = ref({});
const erreur = ref('');
const message = ref('');

async function charger() {
    try {
        dossier.value = await api('GET', `/patients/${utilisateur?.id}/dossier`);
        numero.value = dossier.value.numero ?? '';
        allergies.value = dossier.value.allergies ?? '';
        medicaments.value = dossier.value.medicaments ?? '';
        antecedents.value = dossier.value.antecedents ?? '';
    } catch (e) {
        erreur.value = e.message;
    }
}

onMounted(charger);

async function enregistrer() {
    erreurs.value = {};
    erreur.value = '';
    message.value = '';
    try {
        await api(`PUT`, `/patients/${utilisateur?.id}/dossier`, { numero: numero.value, allergies: allergies.value, medicaments: medicaments.value, antecedents: antecedents.value });
        message.value = 'Dossier enregistré.';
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
    <p v-if="erreur">{{ erreur }}</p>

    <section v-if="dossier && !dossier.consentement">
        <p>Votre dossier médical n'est pas encore lié à Triadex.</p>
        <button v-if="!lier" type="button" @click="lier = true">Liez votre dossier à Triadex</button>

        <form v-else @submit.prevent="enregistrer">
            <label for="numero">Numéro de dossier</label>
            <input id="numero" v-model="numero">
            <p v-if="erreurs.numero">{{ erreurs.numero }}</p>
            <button>Lier</button>
        </form>
    </section>

    <section v-else-if="dossier">
        <form @submit.prevent="enregistrer">
            <p>Dossier n° <strong>{{ dossier.numero }}</strong></p>

            <label for="allergies">Allergies</label>
            <textarea id="allergies" v-model="allergies"></textarea>

            <label for="medicaments">Médicaments</label>
            <textarea id="medicaments" v-model="medicaments"></textarea>

            <label for="antecedents">Antécédents</label>
            <textarea id="antecedents" v-model="antecedents"></textarea>

            <button>Enregistrer</button>
            <p v-if="message">{{ message }}</p>
        </form>

        <h2>Mes visites archivées</h2>
        <p v-if="dossier.billets.length === 0">Aucune visite archivée.</p>
        <ul>
            <li v-for="b in dossier.billets" :key="b.id">{{ b.cree_le }} — {{ b.symptomes }}</li>
        </ul>
    </section>
</template>