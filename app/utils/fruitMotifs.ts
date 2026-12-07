import arancia from '~/assets/fruits/arancia.svg?raw'
import cipolla from '~/assets/fruits/cipolla.svg?raw'
import fragola from '~/assets/fruits/fragola.svg?raw'
import gelsi from '~/assets/fruits/gelsi.svg?raw'
import mandorla from '~/assets/fruits/mandorla.svg?raw'
import melanzana from '~/assets/fruits/melanzana.svg?raw'
import pera from '~/assets/fruits/pera.svg?raw'
import pistacchio from '~/assets/fruits/pistacchio.svg?raw'
import pomodoro from '~/assets/fruits/pomodoro.svg?raw'

export type FruitMotifKey =
    | 'strawberry'
    | 'pistachio'
    | 'orange'
    | 'tomato'
    | 'onion'
    | 'mulberry'
    | 'almond'
    | 'pear'
    | 'eggplant'

const motifs: Record<FruitMotifKey, string> = {
    strawberry: fragola,
    pistachio: pistacchio,
    orange: arancia,
    tomato: pomodoro,
    onion: cipolla,
    mulberry: gelsi,
    almond: mandorla,
    pear: pera,
    eggplant: melanzana,
}

export function getFruitMotifMarkup(key: FruitMotifKey | string) {
    return motifs[key as FruitMotifKey] || motifs.strawberry
}
