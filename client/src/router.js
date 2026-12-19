import { createRouter, createWebHistory } from 'vue-router';
import accueil from './views/Accueil.vue'
import introuvable from './views/Introuvable.vue'
import connexion from './views/Connexion.vue';
import prendreBillet from './views/PrendreBillet.vue';

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: accueil },
    { path: '/connexion', component: connexion },
    { path: '/prendre-billet', component: prendreBillet },
    { path: '/:pathMatch(.*)*', component: introuvable },
  ],
});