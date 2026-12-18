import { createRouter, createWebHistory } from 'vue-router';
import accueil from './views/Accueil.vue'
import introuvable from './views/Introuvable.vue'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: accueil },
    { path: '/:pathMatch(.*)*', component: introuvable },
  ],
});