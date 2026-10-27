import basicShapes from '../../../svgedit-master/src/editor/extensions/ext-shapes/shapelib/basic.json';
import arrowShapes from '../../../svgedit-master/src/editor/extensions/ext-shapes/shapelib/arrow.json';
import symbolShapes from '../../../svgedit-master/src/editor/extensions/ext-shapes/shapelib/symbol.json';
import flowchartShapes from '../../../svgedit-master/src/editor/extensions/ext-shapes/shapelib/flowchart.json';
import animalShapes from '../../../svgedit-master/src/editor/extensions/ext-shapes/shapelib/animal.json';
import gameShapes from '../../../svgedit-master/src/editor/extensions/ext-shapes/shapelib/game.json';
import musicShapes from '../../../svgedit-master/src/editor/extensions/ext-shapes/shapelib/music.json';
import objectShapes from '../../../svgedit-master/src/editor/extensions/ext-shapes/shapelib/object.json';
import dialogBalloonShapes from '../../../svgedit-master/src/editor/extensions/ext-shapes/shapelib/dialog_balloon.json';
import electronicsShapes from '../../../svgedit-master/src/editor/extensions/ext-shapes/shapelib/electronics.json';
import mathShapes from '../../../svgedit-master/src/editor/extensions/ext-shapes/shapelib/math.json';
import miscShapes from '../../../svgedit-master/src/editor/extensions/ext-shapes/shapelib/misc.json';
import { shieldPath } from '../geometry/shieldPath.ts';

export interface PredefinedShape {
  id: string;
  name: string;
  category: string;
  d: string;
  viewBox?: string;
}

export interface ShapeCategory {
  id: string;
  title: string;
  iconName: string;
  shapes: PredefinedShape[];
}

function normalizeName(key: string): string {
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function mapShapesData(category: string, dataRecord: Record<string, string>): PredefinedShape[] {
  return Object.entries(dataRecord).map(([key, d]) => ({
    id: `${category}-${key}`,
    name: normalizeName(key),
    category,
    d,
    viewBox: '0 0 300 300',
  }));
}

export const SHAPE_CATEGORIES: ShapeCategory[] = [
  {
    id: 'basic',
    title: 'Básicas y Geometría',
    iconName: 'Square',
    shapes: mapShapesData('basic', (basicShapes as any).data || basicShapes),
  },
  {
    id: 'arrow',
    title: 'Flechas y Banners',
    iconName: 'ArrowRight',
    shapes: mapShapesData('arrow', (arrowShapes as any).data || arrowShapes),
  },
  {
    id: 'symbol',
    title: 'Símbolos e Insignias',
    iconName: 'Sparkles',
    shapes: mapShapesData('symbol', (symbolShapes as any).data || symbolShapes),
  },
  {
    id: 'flowchart',
    title: 'Diagramas y Flujo',
    iconName: 'GitBranch',
    shapes: mapShapesData('flowchart', (flowchartShapes as any).data || flowchartShapes),
  },
  {
    id: 'dialog_balloon',
    title: 'Globos y Viñetas',
    iconName: 'MessageSquare',
    shapes: mapShapesData('dialog_balloon', (dialogBalloonShapes as any).data || dialogBalloonShapes),
  },
  {
    id: 'animal',
    title: 'Mascotas y Animales',
    iconName: 'Cat',
    shapes: mapShapesData('animal', (animalShapes as any).data || animalShapes),
  },
  {
    id: 'object',
    title: 'Objetos y Herramientas',
    iconName: 'Box',
    shapes: mapShapesData('object', (objectShapes as any).data || objectShapes),
  },
  {
    id: 'music',
    title: 'Música y Arte',
    iconName: 'Music',
    shapes: mapShapesData('music', (musicShapes as any).data || musicShapes),
  },
  {
    id: 'game',
    title: 'Gaming y Juegos',
    iconName: 'Gamepad2',
    shapes: mapShapesData('game', (gameShapes as any).data || gameShapes),
  },
  {
    id: 'electronics',
    title: 'Electrónica y Tech',
    iconName: 'Cpu',
    shapes: mapShapesData('electronics', (electronicsShapes as any).data || electronicsShapes),
  },
  {
    id: 'math',
    title: 'Matemáticas y Ciencia',
    iconName: 'Hash',
    shapes: mapShapesData('math', (mathShapes as any).data || mathShapes),
  },
  {
    id: 'misc',
    title: 'Misceláneos',
    iconName: 'Compass',
    shapes: mapShapesData('misc', (miscShapes as any).data || miscShapes),
  },
  {
    id: 'marca',
    title: 'Marca',
    iconName: 'Shield',
    shapes: [
      {
        id: 'marca-escudo',
        name: 'Escudo',
        category: 'marca',
        d: shieldPath(44, 8, 212, 284),
        viewBox: '0 0 300 300',
      },
    ],
  },
];

export const ALL_PREDEFINED_SHAPES: PredefinedShape[] = SHAPE_CATEGORIES.flatMap((c) => c.shapes);
