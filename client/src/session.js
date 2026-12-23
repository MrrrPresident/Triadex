import { ref } from 'vue';

export const utilisateur = ref(JSON.parse(localStorage.getItem('utilisateur')));

export function deconnecter() {
    localStorage.removeItem('jeton');
    localStorage.removeItem('utilisateur');
    utilisateur.value = null;
}