<script setup>
import { useRouter } from 'vue-router';
import { utilisateur, deconnecter } from './session.js';


const nomsRoles = { patient: 'Patient', secretaire: 'Secrétaire', infirmier: 'Infirmier', docteur: 'Docteur' };
const router = useRouter();

function quitter() {
  deconnecter();
  router.push('/connexion');
}
</script>

<template>
  <nav>
    <RouterLink to="/">Accueil</RouterLink>
    <template v-if="utilisateur?.role === 'patient'">
      <RouterLink to="/gerer-billet">Gérer mes billets</RouterLink>
      <RouterLink to="/mon-dossier">Mon dossier</RouterLink>
    </template>
    <RouterLink v-if="utilisateur && utilisateur?.role !== 'patient'" to="/file">Voir la file d'attente</RouterLink>

    <RouterLink v-if="!utilisateur" to="/connexion">Connexion</RouterLink>
    <template v-else>
      <span>{{ utilisateur.nom }} ({{ nomsRoles[utilisateur.role] }})</span>
      <button type="button" @click="quitter">Déconnexion</button>
    </template>
  </nav>
  <main>
    <RouterView />
  </main>
</template>