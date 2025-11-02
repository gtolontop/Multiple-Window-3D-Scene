# Multiple-Window-3D-Scene

Une application web interactive qui permet à plusieurs fenêtres de navigateur de communiquer et de partager une scène 3D. Les particules peuvent "voyager" entre les fenêtres, créant l'illusion d'un espace 3D partagé à travers plusieurs fenêtres physiques.

## Fonctionnalités

- Scène 3D synchronisée entre plusieurs fenêtres de navigateur
- Particules qui se déplacent entre les fenêtres adjacentes
- Communication inter-fenêtres via LocalStorage
- Détection automatique de la position des fenêtres
- Faisceaux visuels montrant les connexions entre fenêtres
- Animations fluides à 60 FPS avec Three.js

## Installation

```bash
npm install
```

## Démarrage

```bash
npm run dev
```

L'application s'ouvrira automatiquement dans votre navigateur à [http://localhost:3000](http://localhost:3000)

## Utilisation

1. Ouvrez l'application dans votre navigateur
2. Ouvrez de nouvelles fenêtres (Ctrl+N ou Cmd+N)
3. Arrangez les fenêtres côte à côte sur votre écran
4. Cliquez n'importe où dans une fenêtre pour générer des particules
5. Appuyez sur **Espace** pour émettre des particules depuis la sphère centrale
6. Observez les particules voyager entre les fenêtres !

## Architecture

### Technologies Utilisées

- **Three.js** - Rendu 3D et animations
- **Vite** - Build tool et dev server
- **LocalStorage API** - Communication inter-fenêtres
- **Window API** - Détection de position des fenêtres

### Structure du Projet

```
├── src/
│   ├── main.js              # Point d'entrée principal
│   ├── WindowManager.js     # Gestion des fenêtres et communication
│   ├── SceneManager.js      # Gestion de la scène Three.js
│   ├── ParticleSystem.js    # Système de particules
│   ├── Particle.js          # Classe Particule individuelle
│   └── utils.js             # Fonctions utilitaires
├── index.html               # Page HTML principale
├── package.json
└── vite.config.js
```

### Comment ça Marche

1. **Détection des Fenêtres**: Chaque fenêtre track sa position (screenX, screenY) et taille
2. **Synchronisation**: Les données de position sont partagées via LocalStorage
3. **Transfert de Particules**: Quand une particule sort des limites d'une fenêtre, elle est transférée à la fenêtre adjacente
4. **Coordonnées Globales**: Les positions locales sont converties en coordonnées globales d'écran pour un transfert précis

## Build pour Production

```bash
npm run build
```

Les fichiers de production seront générés dans le dossier `dist/`.

## Prévisualisation de Production

```bash
npm run preview
```

## Personnalisation

Vous pouvez modifier les paramètres dans les fichiers source :

- **Couleurs des sphères**: `SceneManager.js` - méthode `getRandomColor()`
- **Nombre max de particules**: `ParticleSystem.js` - propriété `maxParticles`
- **Durée de vie des particules**: `Particle.js` - propriété `lifespan`
- **Vitesse des particules**: `ParticleSystem.js` - méthode `emitParticleBurst()`

## Dépannage

**Les fenêtres ne se détectent pas:**
- Assurez-vous que LocalStorage est activé dans votre navigateur
- Vérifiez que les fenêtres sont sur le même domaine (localhost)

**Les particules ne se transfèrent pas:**
- Arrangez les fenêtres plus proches les unes des autres
- Vérifiez la console pour les erreurs JavaScript

**Performance lente:**
- Réduisez le nombre de particules actives
- Fermez des fenêtres supplémentaires
- Vérifiez l'accélération matérielle du navigateur

## License

MIT