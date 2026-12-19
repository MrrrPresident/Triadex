export function transitionPermise(actuel, suivant) {
    const suivants = {
        en_attente: 'en_cours',
        en_cours: 'termine',
    };

    return suivants[actuel] === suivant;
}