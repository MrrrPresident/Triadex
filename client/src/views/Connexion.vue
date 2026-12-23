<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../api.js';
import { utilisateur } from '../session.js';

const courriel = ref('');
const motDePasse = ref('');
const erreur = ref('');
const router = useRouter();

const nouveauNom = ref('');
const nouveauCourriel = ref('');
const nouveauMotDePasse = ref('');
const erreurs = ref({});

async function inscrire() {
    erreurs.value = {};
    erreur.value = '';
    try {
        const reponse = await api('POST', '/auth/inscription', { nom: nouveauNom.value, courriel: nouveauCourriel.value, motDePasse: nouveauMotDePasse.value });
        localStorage.setItem('jeton', reponse.jeton);
        localStorage.setItem('utilisateur', JSON.stringify(reponse.utilisateur));
        utilisateur.value = reponse.utilisateur;
        router.push('/');
    } catch (e) {
        if (e.statut === 422) {
            erreurs.value = e.donnees.erreurs;
        } else {
            erreur.value = e.message;
        }
    }
}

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
        <p v-if="erreur" class="erreur">{{ erreur }}</p>
    </form>
    <form @submit.prevent="inscrire">
        <h2>Créer un compte</h2>
        <label for="nouveauNom">Nom</label>
        <input id="nouveauNom" v-model="nouveauNom" required>
        <p v-if="erreurs.nom" class="erreur">{{ erreurs.nom }}</p>
        <label for="nouveauCourriel">Courriel</label>
        <input id="nouveauCourriel" v-model="nouveauCourriel" type="email" required>
        <p v-if="erreurs.courriel" class="erreur">{{ erreurs.courriel }}</p>
        <label for="nouveauMotDePasse">Mot de passe</label>
        <input id="nouveauMotDePasse" v-model="nouveauMotDePasse" type="password" required>
        <p v-if="erreurs.motDePasse" class="erreur">{{ erreurs.motDePasse }}</p>
        <button>Créer mon compte</button>
    </form>
</template>