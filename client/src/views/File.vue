<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { api } from '../api.js';
import { utilisateur } from '../session.js';

const billets = ref([]);
const salles = ref([]);
const ressources = ref([]);
const choisi = ref(null);
const priorite = ref('');
const salleId = ref('');
const ressourceId = ref('');
const erreurs = ref({});
const erreur = ref('');
const message = ref('');
const services = ref([]);
const serviceEnvoi = ref('');
const tests = ref([]);
const typeTest = ref('');
const notes = ref('');
const filtreService = ref('');
const filtreEtape = ref('');
const nomsEtapes = {
    en_attente: 'En attente',
    en_cours: 'En cours',
    termine: 'Terminé',
};
const nomsPriorites = {
    1: 'Réanimation',
    2: 'Très urgent',
    3: 'Urgent',
    4: 'Moins urgent',
    5: 'Non urgent'
};
const messagesFin = {
    archive: 'Billet terminé et archivé dans le dossier.',
    en_attente: `Billet terminé. Le patient a 72 h pour accepter l'archivage.`,
    refuse: 'Billet terminé. Il sera effacé dans 72 h.',
};

async function chargerTests() {
    tests.value = await api('GET', `/flux/${choisi.value.flux_id}/tests`);
}

async function charger() {
    const params = new URLSearchParams();
    if (filtreService.value) {
        params.append('service', filtreService.value);
    }
    if (filtreEtape.value) {
        params.append('etape', filtreEtape.value);
    }
    billets.value = await api('GET', `/billets?${params}`);
}

onMounted(async () => {
    try {
        await charger();
        salles.value = await api('GET', '/salles');
        services.value = await api('GET', '/services');
    } catch (e) {
        erreur.value = e.message;
    }
});

const minuterie = setInterval(() => charger().catch(() => { }), 5000);
onUnmounted(() => clearInterval(minuterie));

async function choisir(billet) {
    erreurs.value = {};
    erreur.value = '';
    message.value = '';
    choisi.value = billet;
    priorite.value = billet.priorite ?? '';
    salleId.value = billet.salle_id ?? '';
    notes.value = billet.notes ?? '';
    ressourceId.value = billet.ressource_id ?? '';
    ressources.value = await api('GET', `/ressources?service=${billet.service_id}`);
    await chargerTests();
}

async function trier() {
    erreurs.value = {};
    erreur.value = '';
    message.value = '';
    try {
        await api('PUT', `/flux/${choisi.value.flux_id}`, { priorite: priorite.value, salleId: salleId.value, ressourceId: ressourceId.value });
        message.value = 'Triage enregistré.';
        await charger();
    } catch (e) {
        if (e.statut === 422) {
            erreurs.value = e.donnees.erreurs;
        } else {
            erreur.value = e.message;
        }
    }
}

async function enregistrerNotes() {
    erreurs.value = {};
    erreur.value = '';
    message.value = '';
    try {
        await api('PUT', `/flux/${choisi.value.flux_id}/notes`, { notes: notes.value });
        message.value = 'Note enregistrée.';
        await charger();
    } catch (e) {
        if (e.statut === 422) {
            erreurs.value = e.donnees.erreurs;
        } else {
            erreur.value = e.message;
        }
    }
}

async function changerStatut(statut) {
    erreurs.value = {};
    erreur.value = '';
    message.value = '';
    try {
        await api('PATCH', `/flux/${choisi.value.flux_id}/statut`, { statut });
        message.value = 'Statut enregistré.';
        await charger();
        choisi.value = null;
    } catch (e) {
        if (e.statut === 422) {
            erreurs.value = e.donnees.erreurs;
        } else {
            erreur.value = e.message;
        }
    }
}

async function terminerBillet() {
    if (!confirm(`Terminer la visite de ${choisi.value.numero} ?`)) return;
    erreurs.value = {};
    erreur.value = '';
    message.value = '';
    try {
        const reponse = await api('PATCH', `/billets/${choisi.value.id}/fin`);
        message.value = messagesFin[reponse.resultat];
        await charger();
        choisi.value = null;
    } catch (e) {
        if (e.statut === 422) {
            erreurs.value = e.donnees.erreurs;
        } else {
            erreur.value = e.message;
        }
    }
}

async function ajouterTest() {
    erreurs.value = {};
    erreur.value = '';
    message.value = '';
    try {
        await api('POST', `/flux/${choisi.value.flux_id}/tests`, { typeTest: typeTest.value });
        message.value = 'Test ajouté.';
        typeTest.value = '';
        await chargerTests();
    } catch (e) {
        if (e.statut === 422) {
            erreurs.value = e.donnees.erreurs;
        } else {
            erreur.value = e.message;
        }
    }
}

async function modifierTest(t) {
    erreurs.value = {};
    erreur.value = '';
    message.value = '';
    try {
        await api('PUT', `/flux/${choisi.value.flux_id}/tests/${t.id}`, { statut: t.statut, resultat: t.resultat || null });
        message.value = 'Test enregistré.';
        await chargerTests();
    } catch (e) {
        if (e.statut === 422) {
            erreurs.value = e.donnees.erreurs;
        } else {
            erreur.value = e.message;
            await chargerTests();
        }
    }
}

async function retirerTest(t) {
    if (!confirm(`Retirer le test « ${t.type_test} » ?`)) {
        return;
    }
    erreurs.value = {};
    erreur.value = '';
    message.value = '';
    try {
        await api('DELETE', `/flux/${choisi.value.flux_id}/tests/${t.id}`);
        message.value = 'Test retiré.';
        await chargerTests();
    } catch (e) {
        erreur.value = e.message;
        await chargerTests();
    }
}

async function envoyer() {
    erreurs.value = {};
    erreur.value = '';
    message.value = '';
    try {
        const reponse = await api('POST', `/billets/${choisi.value.id}/flux`, { serviceId: serviceEnvoi.value });
        message.value = `Billet envoyé : nouveau numéro ${reponse.numero}.`;
        await charger();
        choisi.value = null;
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
    <h1>File des billets</h1>
    <label for="filtreService">Service</label>
    <select id="filtreService" v-model="filtreService" @change="charger">
        <option value="">Tous</option>
        <option v-for="s in services" :key="s.id" :value="s.id">{{ s.nom }}</option>
    </select>

    <label for="filtreEtape">Étape</label>
    <select id="filtreEtape" v-model="filtreEtape" @change="charger">
        <option value="">Toutes</option>
        <option v-for="(nom, code) in nomsEtapes" :key="code" :value="code">{{ nom }}</option>
    </select>
    <table>
        <thead>
            <tr>
                <th>Numéro</th>
                <th>Arrivée</th>
                <th>Patient</th>
                <th>Service</th>
                <th>Étape</th>
                <th>Priorité</th>
                <th>Assigné à</th>
                <th></th>
                <th></th>
            </tr>
        </thead>
        <tbody>
            <tr v-for="b in billets" :key="b.id">
                <td>{{ b.numero }}</td>
                <td>{{ b.cree_le }}</td>
                <td>{{ b.patient }}</td>
                <td>{{ b.service }}</td>
                <td>{{ nomsEtapes[b.etape] }}</td>
                <td>
                    <span v-if="b.priorite" :class="['priorite', `p${b.priorite}`]"
                        :title="nomsPriorites[b.priorite]">{{ b.priorite }}</span>
                    <span v-else class="priorite non-trie">Non trié</span>
                </td>
                <td>{{ b.ressource ?? '—' }}</td>
                <td><button @click="choisir(b)">Trier</button></td>
                <td>
                    <RouterLink v-if="utilisateur.role !== 'secretaire'" :to="`/dossier-patient/${b.patient_id}`">Voir
                        le dossier</RouterLink>
                </td>
            </tr>
        </tbody>
    </table>

    <form v-if="choisi" @submit.prevent="trier">
        <h2>Triage de {{ choisi.numero }}</h2>
        <p>Symptômes : <strong>{{ choisi.symptomes }}</strong></p>

        <template v-if="utilisateur.role === 'secretaire'">
            <label for="priorite">Priorité</label>
            <select id="priorite" v-model="priorite">
                <option v-for="n in 5" :key="n" :value="n">{{ n }}</option>
            </select>

            <p v-if="erreurs.priorite" class="erreur">{{ erreurs.priorite }}</p>

            <label for="salleId">Salle</label>
            <select id="salleId" v-model="salleId">
                <option v-for="s in salles" :key="s.id" :value="s.id">
                    Pavillon {{ s.pavillon }}, salle {{ s.numero }}
                </option>
            </select>

            <p v-if="erreurs.salleId" class="erreur">{{ erreurs.salleId }}</p>

            <label for="ressourceId">Ressource</label>
            <select id="ressourceId" v-model="ressourceId">
                <option v-for="r in ressources" :key="r.id" :value="r.id">{{ r.nom }}</option>
            </select>

            <p v-if="erreurs.ressourceId" class="erreur">{{ erreurs.ressourceId }}</p>
            <button>Enregistrer</button>
        </template>

        <h3>Étape</h3>
        <button v-if="choisi.etape === 'en_attente'" type="button" @click="changerStatut('en_cours')">Commencer</button>
        <button v-if="choisi.etape === 'en_cours'" type="button" @click="changerStatut('termine')">Terminer</button>
        <button v-if="utilisateur.role === 'docteur'" type="button" @click="terminerBillet">Terminer la visite</button>

        <p v-if="erreurs.statut" class="erreur">{{ erreurs.statut }}</p>

        <div v-if="choisi.etape === 'termine'">
            <label for="serviceEnvoi">Envoyer au service</label>
            <select id="serviceEnvoi" v-model="serviceEnvoi">
                <option v-for="s in services" :key="s.id" :value="s.id">
                    {{ s.nom }}
                </option>
            </select>
            <p v-if="erreurs.serviceId" class="erreur">{{ erreurs.serviceId }}</p>
            <button type="button" @click="envoyer()">Envoyer</button>
        </div>
    </form>

    <p v-if="erreur" class="avis erreur" role="alert">{{ erreur }}</p>
    <p v-if="message" class="avis message" role="status">{{ message }}</p>

    <section v-if="choisi && ['infirmier', 'docteur'].includes(utilisateur.role)">
        <h2>Notes</h2>
        <label for="notes">Note du passage</label>
        <textarea id="notes" v-model="notes" placeholder="Note sur le ou la patient(e)…"></textarea>
        <p v-if="erreurs.notes" class="erreur">{{ erreurs.notes }}</p>
        <button type="button" @click="enregistrerNotes">Enregistrer la note</button>
    </section>

    <section v-if="choisi">
        <h2>Tests</h2>
        <p v-if="tests.length === 0">Aucun test.</p>
        <table v-else>
            <thead>
                <tr>
                    <th>Test</th>
                    <th>Statut</th>
                    <th>Résultat</th>
                    <th></th>
                    <th></th>
                </tr>
            </thead>
            <tbody>
                <tr v-for="t in tests" :key="t.id">
                    <td>{{ t.type_test }}</td>
                    <td>
                        <select v-model="t.statut">
                            <option value="a_faire">À faire</option>
                            <option value="en_cours">En cours</option>
                            <option value="fini">Fini</option>
                        </select>
                    </td>
                    <td><input v-model="t.resultat"></td>
                    <td><button type="button" @click="modifierTest(t)">Enregistrer</button></td>
                    <td><button type="button" @click="retirerTest(t)">Supprimer</button></td>
                </tr>
            </tbody>
        </table>
        <p v-if="erreurs.resultat" class="erreur">{{ erreurs.resultat }}</p>
        <label for="typeTest">Test</label>
        <input id="typeTest" v-model="typeTest">
        <p v-if="erreurs.typeTest" class="erreur">{{ erreurs.typeTest }}</p>
        <button type="button" @click="ajouterTest()">Ajouter un test</button>
    </section>
</template>