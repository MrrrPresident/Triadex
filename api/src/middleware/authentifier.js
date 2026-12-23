import jwt from 'jsonwebtoken';

export function authentifier(req, res, next) {
    const entete = req.headers.authorization ?? '';
    const jeton = entete.replace('Bearer ', '');

    try {
        const { id, nom, role } = jwt.verify(jeton, process.env.JWT_SECRET);
        req.utilisateur = { id, nom, role };
        next()
    } catch (error) {
        res.status(401).set('WWW-Authenticate', 'Bearer').json({ erreur: 'Authentification nécessaire.' });
    }
}