export function exigerRole(...roles) {
    return (req, res, next) => {
        if (roles.includes(req.utilisateur.role)) {
            return next();
        }
        res.status(403).json({ erreur: `Vous n'avez pas les accès nécessaires.` });
    };
}