<template>
  <nav>
    <RouterLink to="/">Accueil</RouterLink>
    <RouterLink to="/prendre-billet">Gérer mes billets</RouterLink>
    <RouterLink to="/mon-dossier">Mon dossier</RouterLink>
    <RouterLink to="/file">Voir la file d'attente</RouterLink>
    <RouterLink to="/connexion">Connexion</RouterLink>
  </nav>
  <RouterView />
</template>