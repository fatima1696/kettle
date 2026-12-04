import type React from 'react';
import type { SceneProps } from '../lib/types';
import { KettleHook, KettleHeat, KettleCollapse, KettleBoil } from './KettleScenes';
export const registry: Record<string, React.FC<SceneProps>> = { KettleHook, KettleHeat, KettleCollapse, KettleBoil };
