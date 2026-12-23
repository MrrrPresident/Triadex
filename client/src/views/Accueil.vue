<script setup>
import { utilisateur } from '../session.js';
</script>

<template>
  <section class="banniere">
    <h1>Triadex</h1>
    <p>Le triage à l'urgence, sans attendre dans le flou : prenez votre billet, suivez votre passage d'un service à
      l'autre.</p>

    <RouterLink v-if="!utilisateur" to="/connexion" class="bouton">Se connecter ou créer un compte</RouterLink>
    <RouterLink v-else-if="utilisateur.role === 'patient'" to="/gerer-billet" class="bouton">Prendre ou suivre mon
      billet</RouterLink>
    <RouterLink v-else to="/file" class="bouton">Voir la file d'attente</RouterLink>
  </section>

  <h2>Comment ça marche</h2>
  <div class="etapes">
    <section>
      <h3>1. Le billet</h3>
      <p>Le patient décrit ses symptômes et reçoit un numéro, par exemple U3.</p>
    </section>
    <section>
      <h3>2. Le triage</h3>
      <p>Le personnel lui donne une priorité, une salle et une ressource.</p>
    </section>
    <section>
      <h3>3. Le parcours</h3>
      <p>Le billet passe d'un service à l'autre, avec ses notes et ses tests, jusqu'à la fin de la visite.</p>
    </section>
  </div>
</template>