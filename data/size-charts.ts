import type {Product} from './products';
export type SizeChart={key:string;name:string;columns:string[];rows:{size:string;values:number[]}[];tolerance?:number};
const make=(key:string,name:string,sizes:string[],values:number[][],columns=['Largura','Comprimento','Manga']):SizeChart=>({key,name,columns,rows:sizes.map((size,i)=>({size,values:values[i]})),tolerance:5});
const standard=['P','M','G','GG','XG'];
export const sizeCharts={
 babylook:make('camiseta_babylook','Babylook',['P','M','G','GG'],[[45,61,16],[47,65,18],[50,66,18],[51,68,19]]),
 oversized:make('camiseta_oversized','Oversized 30.1',standard,[[53,74,18],[56,75,20],[60,76.5,21],[61.5,78,22],[64,79,22]]),
 boxy:make('camiseta_oversized_boxy','Heavy Oversized Boxy',['P','M','G','GG'],[[59,65,20],[61,67,22],[63,69,24],[65,72,26]]),
 malhao:make('camiseta_oversized_malhao','Malhão Suedine',standard,[[55,76,20],[57,77,21],[60,79,21],[62,82,21],[66,85,23]]),
 heavy:make('camiseta_heavy_oversized','Heavy Oversized',[...standard,'G1'],[[61,75,22],[64,78,22],[65,78,22],[67,79,24],[71,82,24],[73,86,25]]),
 super:make('camiseta_super_oversized','Super Oversized 30.1',standard,[[57,72,25],[59,74,26],[62,78,28],[63,82,29],[65,86,29]]),
 long:make('camiseta_long','Long-Line',['P','M','G','GG'],[[45,72,18],[47.5,78.5,18],[51,79.5,18.5],[52,81.5,19]]),
 premium:make('camiseta_tradicional_premium','Tradicional Premium',standard,[[52,67,19],[52,75,20],[56,76,21],[59,77,21],[61,78,25]]),
 tubular:make('camiseta_tubular','Tubular',['M','G','GG','XG'],[[56,71,18],[57,73,19],[61,75,20],[65,79,21]]),
 bermuda:make('moletom_bermuda','Bermuda Moletom',standard,[[34,47],[37,49],[40,50],[44,52.5],[46,55.5]],['Largura','Comprimento']),
 praia:make('short_praia','Short Praia Microfibra',['P','M','G','GG'],[[38,40],[40,42],[42,44],[44,46]],['Largura','Comprimento']),
 regata:{...make('regata_machao','Regata Machão',['P','M','G','GG'],[[51,70,23],[51.5,70.5,23.5],[53.5,71.5,24.5],[55.5,73.5,25]],['Largura','Comprimento','Manga¹']),tolerance:undefined},
} satisfies Record<string,SizeChart>;
export const sizeChartById:Record<string,keyof typeof sizeCharts>={'gs-001':'boxy','gs-002':'malhao','gs-003':'heavy','gs-005':'super','gs-006':'long','gs-007':'premium','gs-013':'bermuda','gs-014':'praia','gs-024':'regata','gs-025':'tubular'};
export function getSizeChart(product:Pick<Product,'id'|'slug'>):SizeChart|undefined{
 if(product.slug==='camiseta-oversized-summer-break-laranja')return sizeCharts.oversized;
 if(product.slug==='camiseta-babylook-kawaii-heat-rosa')return sizeCharts.babylook;
 const key=sizeChartById[product.id];return key?sizeCharts[key]:undefined;
}
