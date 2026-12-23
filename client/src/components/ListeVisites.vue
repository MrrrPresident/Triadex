<script setup>
defineProps({ billets: Array });
</script>

<template>
    <p v-if="billets.length === 0">Aucune visite archivée.</p>
    <ul>
        <li v-for="b in billets" :key="b.id">{{ b.cree_le }} — {{ b.symptomes }}</li>
    </ul>
</template>