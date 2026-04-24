/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useEffect } from 'react';
import { Heart, Zap, Trophy, MapPin, Target, Rocket, ArrowUpCircle, Shield, Activity, PlusCircle, Play, User } from 'lucide-react';
import { useStore } from '../../store';
import { GameStatus, ShopItem, RUN_SPEED_BASE } from '../../types';
import { audio } from '../System/Audio';

const SHOP_ITEMS: ShopItem[] = [
    {
        id: 'DOUBLE_JUMP',
        name: 'POWER JUMP',
        description: 'Perform a heroic mid-air flip for higher reach.',
        cost: 800,
        icon: ArrowUpCircle,
        oneTime: true
    },
    {
        id: 'MAX_LIFE',
        name: 'STAMINA UP',
        description: 'Increases heart capacity and restores stamina.',
        cost: 1200,
        icon: Activity
    },
    {
        id: 'HEAL',
        name: 'ENERGY DRINK',
        description: 'Restores 1 Heart instantly.',
        cost: 500,
        icon: PlusCircle
    },
    {
        id: 'IMMORTAL',
        name: 'HERO MODE',
        description: 'Unlock special aura: Press Space/Tap to be invincible for 5s.',
        cost: 2500,
        icon: Shield,
        oneTime: true
    }
];

const ShopScreen: React.FC = () => {
    const { score, buyItem, closeShop, hasDoubleJump, hasImmortality } = useStore();
    const [items, setItems] = useState<ShopItem[]>([]);

    useEffect(() => {
        let pool = SHOP_ITEMS.filter(item => {
            if (item.id === 'DOUBLE_JUMP' && hasDoubleJump) return false;
            if (item.id === 'IMMORTAL' && hasImmortality) return false;
            return true;
        });
        pool = pool.sort(() => 0.5 - Math.random());
        setItems(pool.slice(0, 3));
    }, [hasDoubleJump, hasImmortality]);

    return (
        <div className="absolute inset-0 bg-[#004d00]/90 z-[100] text-white pointer-events-auto backdrop-blur-md overflow-y-auto font-anime">
             <div className="flex flex-col items-center justify-center min-h-full py-8 px-4">
                 <h2 className="text-4xl md:text-6xl text-yellow-400 mb-2 tracking-widest text-center stroke-black">STADIUM SHOP</h2>
                 <div className="flex items-center text-white mb-6 md:mb-8 font-sans font-bold">
                     <span className="text-base md:text-lg mr-2 uppercase">TOTAL BALLS:</span>
                     <span className="text-xl md:text-3xl">{score.toLocaleString()}</span>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 max-w-4xl w-full mb-8">
                     {items.map(item => {
                         const Icon = item.icon;
                         const canAfford = score >= item.cost;
                         return (
                             <div key={item.id} className="bg-white/10 border-2 border-white/20 p-4 md:p-6 rounded-2xl flex flex-col items-center text-center hover:scale-105 transition-all">
                                 <div className="bg-yellow-400 p-3 md:p-4 rounded-full mb-3 md:mb-4 shadow-[0_0_15px_gold]">
                                     <Icon className="w-6 h-6 md:w-8 md:h-8 text-black" />
                                 </div>
                                 <h3 className="text-2xl md:text-3xl mb-1">{item.name}</h3>
                                 <p className="text-white/80 font-sans font-medium text-xs md:text-sm mb-4 h-12 flex items-center justify-center">{item.description}</p>
                                 <button 
                                    onClick={() => buyItem(item.id as any, item.cost)}
                                    disabled={!canAfford}
                                    className={`px-4 md:px-6 py-2 rounded-full font-bold w-full text-base md:text-lg border-b-4 ${canAfford ? 'bg-blue-500 border-blue-700 hover:brightness-110 text-white' : 'bg-gray-400 border-gray-600 cursor-not-allowed opacity-50 text-gray-200'}`}
                                 >
                                     {item.cost} BALLS
                                 </button>
                             </div>
                         );
                     })}
                 </div>

                 <button 
                    onClick={closeShop}
                    className="flex items-center px-8 md:px-12 py-4 bg-yellow-400 text-black font-black text-xl md:text-2xl rounded-full hover:scale-110 transition-all shadow-[0_0_30px_gold] border-b-4 border-yellow-600"
                 >
                     BACK TO MATCH <Play className="ml-2 w-6 h-6" fill="black" />
                 </button>
             </div>
        </div>
    );
};

export const HUD: React.FC = () => {
  const { score, lives, maxLives, collectedLetters, status, level, restartGame, startGame, gemsCollected, distance, isImmortalityActive, speed, hasImmortality } = useStore();
  const target = ['J', 'A', 'M', 'E', 'L', '!'];
  const colors = ['#ffffff', '#3b82f6', '#ffffff', '#3b82f6', '#ffffff', '#ef4444'];

  const containerClass = "absolute inset-0 pointer-events-none flex flex-col justify-between p-4 md:p-8 z-50 font-anime";

  if (status === GameStatus.SHOP) {
      return <ShopScreen />;
  }

  if (status === GameStatus.MENU) {
      return (
          <div className="absolute inset-0 flex items-center justify-center z-[100] bg-cyan-900/40 backdrop-blur-sm p-4 pointer-events-auto">
              <div className="flex flex-col items-center max-w-lg w-full scale-in animate-in duration-500">
                  <div className="relative mb-[-40px] z-10">
                      <h1 className="text-6xl md:text-9xl text-white font-anime tracking-tighter drop-shadow-[4px_4px_0_#ef4444] text-center italic">
                        JAMEL!
                      </h1>
                      <div className="bg-blue-600 text-white px-4 py-1 text-xl md:text-2xl rotate-[-2deg] inline-block absolute bottom-[-10px] right-0 shadow-xl font-anime">
                        HERO ROAD
                      </div>
                  </div>

                  <div className="bg-white/90 p-8 rounded-[40px] shadow-2xl border-4 border-blue-500 w-full flex flex-col items-center pt-16">
                      <p className="text-blue-900 font-bold mb-8 text-center text-sm md:text-base font-sans px-4 uppercase tracking-widest">
                        Help Jamel dribble through obstacles and reach the legendary stadium! 
                      </p>
                      
                      <button 
                          onClick={() => { audio.init(); startGame(); }}
                          className="w-full group relative px-8 py-5 bg-blue-600 border-b-[8px] border-blue-900 text-white font-anime text-3xl md:text-4xl rounded-full hover:scale-105 transition-all hover:bg-blue-500"
                      >
                          START THE MATCH!
                      </button>

                      <div className="mt-6 flex flex-wrap justify-center gap-4">
                         <div className="flex items-center text-xs text-blue-900/60 font-sans font-bold uppercase"><Zap className="w-4 h-4 mr-1 text-yellow-500"/> ARROWS / SWIPE</div>
                         <div className="flex items-center text-xs text-blue-900/60 font-sans font-bold uppercase"><ArrowUpCircle className="w-4 h-4 mr-1 text-blue-500"/> SPACE / TAP UP</div>
                         <div className="flex items-center text-xs text-blue-900/60 font-sans font-bold uppercase"><Shield className="w-4 h-4 mr-1 text-purple-500"/> POWER BUTTON</div>
                      </div>
                  </div>
              </div>
          </div>
      );
  }

  if (status === GameStatus.GAME_OVER) {
      return (
          <div className="absolute inset-0 bg-[#002e5a]/95 z-[100] text-white pointer-events-auto backdrop-blur-md flex flex-col items-center justify-center font-anime p-4">
                <h1 className="text-6xl md:text-9xl mb-8 drop-shadow-[5px_5px_0_red] italic text-center">FULL TIME!</h1>
                
                <div className="bg-white p-6 md:p-8 rounded-[30px] border-4 border-blue-400 w-full max-w-md shadow-2xl mb-8">
                    <div className="space-y-4">
                        <div className="flex justify-between items-center text-blue-900 text-xl md:text-2xl border-b border-blue-100 pb-2">
                            <span>LEVEL REACHED:</span>
                            <span className="text-blue-600">{level}</span>
                        </div>
                        <div className="flex justify-between items-center text-blue-900 text-xl md:text-2xl border-b border-blue-100 pb-2">
                            <span>BALLS COLLECTED:</span>
                            <span className="text-blue-600">{gemsCollected}</span>
                        </div>
                        <div className="flex justify-between items-center text-blue-900 text-xl md:text-2xl border-b border-blue-100 pb-2">
                            <span>FIELD TRAVELED:</span>
                            <span className="text-blue-600">{Math.floor(distance)}m</span>
                        </div>
                        <div className="flex justify-between items-center text-blue-900 text-3xl md:text-4xl pt-4 font-black">
                            <span>TOTAL SCORE</span>
                            <span className="text-red-500">{score.toLocaleString()}</span>
                        </div>
                    </div>
                </div>

                <button 
                  onClick={() => { audio.init(); restartGame(); }}
                  className="px-12 py-5 bg-yellow-400 border-b-[8px] border-yellow-700 text-black font-black text-2xl md:text-4xl rounded-full hover:scale-105 transition-all shadow-xl"
                >
                    PLAY REMATCH
                </button>
          </div>
      );
  }

  if (status === GameStatus.VICTORY) {
    return (
        <div className="absolute inset-0 bg-gradient-to-b from-blue-400 to-blue-900 z-[100] text-white pointer-events-auto flex flex-col items-center justify-center font-anime p-4">
            <Trophy className="w-20 h-20 md:w-32 md:h-32 text-yellow-400 mb-6 drop-shadow-2xl animate-bounce" />
            <h1 className="text-6xl md:text-9xl text-white italic drop-shadow-[8px_8px_0_blue] mb-2 text-center">CHAMPION!</h1>
            <p className="text-2xl md:text-4xl text-yellow-200 mb-10 text-center">YOU SCORED THE GOLDEN GOAL!</p>
            
            <div className="bg-white/20 backdrop-blur-md p-8 rounded-[40px] border-4 border-white/30 w-full max-w-lg mb-10 text-center">
                <div className="text-xl md:text-2xl opacity-80 uppercase font-sans font-black mb-2">CHAMPIONS SCORE</div>
                <div className="text-6xl md:text-8xl text-yellow-300 drop-shadow-lg">{score.toLocaleString()}</div>
            </div>

            <button 
                onClick={() => { audio.init(); restartGame(); }}
                className="px-16 py-6 bg-white text-blue-900 font-black text-3xl md:text-4xl rounded-full hover:scale-105 transition-all border-b-[8px] border-gray-300"
            >
                NEW TOURNAMENT
            </button>
        </div>
    );
  }

  return (
    <div className={containerClass}>
        {/* Top Header */}
        <div className="flex justify-between items-start w-full relative">
            <div className="bg-white/90 p-3 md:p-5 rounded-3xl border-4 border-blue-500 shadow-xl transform rotate-[-2deg]">
                <div className="text-xs text-blue-800 font-sans font-black uppercase mb-[-4px]">SCORE</div>
                <div className="text-3xl md:text-5xl text-blue-600 leading-none">
                    {score.toLocaleString()}
                </div>
            </div>
            
            <div className="flex flex-col items-center mt-2">
                <div className="bg-red-500 text-white px-4 py-1 text-lg mb-2 shadow-lg border-2 border-red-700 italic">
                    STAGE {level}
                </div>
                <div className="flex space-x-1 md:space-x-3 bg-black/30 p-2 rounded-full backdrop-blur-md">
                    {[...Array(maxLives)].map((_, i) => (
                        <Heart 
                            key={i} 
                            className={`w-6 h-6 md:w-10 md:h-10 ${i < lives ? 'text-red-500 fill-red-500' : 'text-gray-600 fill-gray-600'} transition-all`} 
                        />
                    ))}
                </div>
            </div>
        </div>
        
        {/* Ability Indicator */}
        {isImmortalityActive && (
             <div className="absolute top-44 left-1/2 transform -translate-x-1/2 text-white bg-blue-500 px-6 py-2 rounded-full border-4 border-white shadow-2xl animate-pulse text-2xl md:text-3xl italic">
                 HERO AURA!
             </div>
        )}

        {/* Jamel Prompt */}
        <div className="absolute top-24 md:top-36 left-1/2 transform -translate-x-1/2 flex flex-col items-center">
            <div className="flex space-x-2 md:space-x-4">
                {target.map((char, idx) => {
                    const isCollected = collectedLetters.includes(idx);
                    const color = colors[idx];
                    return (
                        <div 
                            key={idx}
                            style={{
                                color: isCollected ? (color === '#ffffff' ? '#1e3a8a' : 'white') : 'rgba(255,255,255,0.2)',
                                backgroundColor: isCollected ? color : 'rgba(0,0,0,0.4)',
                                border: `4px solid ${isCollected ? 'white' : 'rgba(255,255,255,0.2)'}`,
                                boxShadow: isCollected ? `0 8px 0 ${color}cc` : 'none'
                            }}
                            className={`w-10 h-14 md:w-16 md:h-20 flex items-center justify-center text-3xl md:text-6xl rounded-2xl transform transition-all duration-500 ${isCollected ? 'scale-110 -rotate-3' : ''}`}
                        >
                            {char}
                        </div>
                    );
                })}
            </div>
        </div>

        {/* Footer info */}
        <div className="w-full flex justify-between items-end pb-8 md:pb-0">
             <div className="flex flex-col items-start gap-2">
                <div className="bg-white/80 px-4 py-2 rounded-full italic text-blue-900 border-2 border-blue-200">
                    FIELD: {Math.floor(distance)}m
                </div>
                {/* Mobile Ability Button */}
                {hasImmortality && !isImmortalityActive && (
                    <button 
                        className="pointer-events-auto md:hidden w-16 h-16 bg-purple-500 rounded-full flex items-center justify-center border-4 border-white shadow-xl active:scale-90 transition-transform"
                        onClick={() => window.dispatchEvent(new Event('player-ability-trigger'))}
                    >
                        <Shield className="w-8 h-8 text-white" />
                    </button>
                )}
             </div>

             <div className="flex flex-col items-end gap-2">
                 <div className="flex items-center space-x-3 bg-yellow-400 px-6 py-2 rounded-2xl border-b-4 border-yellow-700 text-black shadow-lg">
                    <Zap className="w-5 h-5 md:w-6 md:h-6 animate-bounce" fill="black" />
                    <span className="text-xl md:text-2xl">SPEED {Math.round((speed / RUN_SPEED_BASE) * 100)}%</span>
                 </div>
                 
                 {/* Mobile Jump Button */}
                 <button 
                    className="pointer-events-auto md:hidden w-20 h-20 bg-blue-600 rounded-full flex items-center justify-center border-4 border-white shadow-xl active:scale-95 active:bg-blue-500 transition-all mb-4"
                    onClick={() => window.dispatchEvent(new Event('player-jump-trigger'))}
                 >
                    <ArrowUpCircle className="w-10 h-10 text-white" />
                 </button>
             </div>
        </div>
    </div>
  );
};
