<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../api.js';
import { utilisateur } from '../session.js';

const courriel = ref('');
const motDePasse = ref('');
const erreur = ref('');
const router = useRouter();

async function connecter() {
    try {
        const reponse = await api('POST', '/auth/connexion', { courriel: courriel.value, motDePasse: motDePasse.value });
        localStorage.setItem('jeton', reponse.jeton);
        localStorage.setItem('utilisateur', JSON.stringify(reponse.utilisateur));
        utilisateur.value = reponse.utilisateur;
        router.push('/');
    } catch (e) {
        erreur.value = e.message;
    }
}
</script>
<template>
    <form @submit.prevent="connecter">
        <label for="courriel">Courriel</label>
        <input id="courriel" type="email" v-model="courriel" required>
        <label for="motDePasse">Mot de passe</label>
        <input id="motDePasse" type="password" v-model="motDePasse" required>
        <button>Se connecter</button>
        <p v-if="erreur">{{ erreur }}</p>
    </form>
</template>