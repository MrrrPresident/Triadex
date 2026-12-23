export async function api(methode, route, corps) {
    const headers = {};

    if (corps) {
        headers['Content-Type'] = 'application/json';
    }

    const jeton = localStorage.getItem('jeton');
    if (jeton) {
        headers.Authorization = `Bearer ${jeton}`;
    }

    const reponse = await fetch(`/api${route}`, {
        method: methode,
        headers,
        body: corps ? JSON.stringify(corps) : undefined,
    });

    const donnees = reponse.status === 204 ? null : await reponse.json();

    if (!reponse.ok) {
        const erreur = new Error(donnees.erreur ?? Object.values(donnees.erreurs ?? {})[0] ?? 'Erreur');
        erreur.statut = reponse.status;
        erreur.donnees = donnees;
        throw erreur;
    }

    return donnees;
}