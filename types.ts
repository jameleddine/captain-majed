/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/


export enum GameStatus {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  SHOP = 'SHOP',
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY'
}

export enum ObjectType {
  DEFENDER = 'DEFENDER', // Replaces OBSTACLE/ALIEN
  BALL_COLLECTIBLE = 'BALL_COLLECTIBLE', // Replaces GEM
  LETTER = 'LETTER',
  STADIUM_GATE = 'STADIUM_GATE', // Replaces SHOP_PORTAL
  CHALLANGER = 'CHALLANGER', // Moving obstacle
  TACKLE_PROJ = 'TACKLE_PROJ' // Sliding tackle effects/missiles
}

export interface GameObject {
  id: string;
  type: ObjectType;
  position: [number, number, number]; // x, y, z
  active: boolean;
  value?: string; 
  color?: string;
  targetIndex?: number;
  points?: number;
  hasFired?: boolean;
}

export const LANE_WIDTH = 3.0; // Wider field
export const JUMP_HEIGHT = 2.8;
export const JUMP_DURATION = 0.6;
export const RUN_SPEED_BASE = 25.0;
export const SPAWN_DISTANCE = 150;
export const REMOVE_DISTANCE = 20;

export const TEAM_COLORS = [
    '#ffffff', // Majed Team White
    '#3b82f6', // Majed Team Blue
    '#ef4444', // Rival Team Red
];

export interface ShopItem {
    id: string;
    name: string;
    description: string;
    cost: number;
    icon: any; // Lucide icon component
    oneTime?: boolean; // If true, remove from pool after buying
}
