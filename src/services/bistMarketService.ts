import { Capacitor } from '@capacitor/core';
import type { BistScanResult } from '../quant/bistScanner';
import type { Candle } from '../types/forex';
import { EXTRA_BIST_INSTRUMENTS, TEFAS_POPULAR_FUNDS } from './bistFullUniverse';

export type BistAssetType = 'ENDEKS' | 'HISSE' | 'FON';

export interface BistInstrument {
  symbol: string; // e.g. THYAO.IS
  code: string; // e.g. THYAO
  name: string;
  type: BistAssetType;
  sector: string;
  basePrice: number;
}

export const BIST_UNIVERSE: BistInstrument[] = [
  // Ana Endeksler
  { symbol: 'XU100.IS', code: 'XU100', name: 'BIST 100 Endeksi', type: 'ENDEKS', sector: 'Ana Endeks', basePrice: 9850.0 },
  { symbol: 'XU030.IS', code: 'XU030', name: 'BIST 30 Endeksi', type: 'ENDEKS', sector: 'Ana Endeks', basePrice: 10920.0 },

  // BIST 100 Hisse Senetleri (Tam Liste)
  { symbol: 'AEFES.IS', code: 'AEFES', name: 'Anadolu Efes', type: 'HISSE', sector: 'İçecek', basePrice: 218.5 },
  { symbol: 'AGHOL.IS', code: 'AGHOL', name: 'AG Anadolu Grubu Holding', type: 'HISSE', sector: 'Holding', basePrice: 312.0 },
  { symbol: 'AHGAZ.IS', code: 'AHGAZ', name: 'Ahlatcı Doğal Gaz', type: 'HISSE', sector: 'Enerji', basePrice: 19.4 },
  { symbol: 'AKBNK.IS', code: 'AKBNK', name: 'Akbank', type: 'HISSE', sector: 'Bankacılık', basePrice: 63.2 },
  { symbol: 'AKCNS.IS', code: 'AKCNS', name: 'Akçansa Çimento', type: 'HISSE', sector: 'Çimento', basePrice: 168.0 },
  { symbol: 'AKFYE.IS', code: 'AKFYE', name: 'Akfen Yenilenebilir Enerji', type: 'HISSE', sector: 'Enerji', basePrice: 21.8 },
  { symbol: 'AKSA.IS', code: 'AKSA', name: 'Aksa Akrilik', type: 'HISSE', sector: 'Kimya', basePrice: 11.4 },
  { symbol: 'AKSEN.IS', code: 'AKSEN', name: 'Aksa Enerji', type: 'HISSE', sector: 'Enerji', basePrice: 38.6 },
  { symbol: 'ALARK.IS', code: 'ALARK', name: 'Alarko Holding', type: 'HISSE', sector: 'Holding', basePrice: 94.2 },
  { symbol: 'ALFAS.IS', code: 'ALFAS', name: 'Alfa Solar Enerji', type: 'HISSE', sector: 'Yenilenebilir Enerji', basePrice: 64.8 },
  { symbol: 'ANSGR.IS', code: 'ANSGR', name: 'Anadolu Sigorta', type: 'HISSE', sector: 'Sigorta', basePrice: 98.5 },
  { symbol: 'ARCLK.IS', code: 'ARCLK', name: 'Arçelik', type: 'HISSE', sector: 'Dayanıklı Tüketim', basePrice: 138.2 },
  { symbol: 'ARDYZ.IS', code: 'ARDYZ', name: 'ARD Bilişim', type: 'HISSE', sector: 'Yazılım', basePrice: 36.4 },
  { symbol: 'ASELS.IS', code: 'ASELS', name: 'Aselsan', type: 'HISSE', sector: 'Savunma', basePrice: 72.4 },
  { symbol: 'ASTOR.IS', code: 'ASTOR', name: 'Astor Enerji', type: 'HISSE', sector: 'Enerji / Ekipman', basePrice: 108.4 },
  { symbol: 'BERA.IS', code: 'BERA', name: 'Bera Holding', type: 'HISSE', sector: 'Holding', basePrice: 16.9 },
  { symbol: 'BIMAS.IS', code: 'BIMAS', name: 'BİM Mağazalar', type: 'HISSE', sector: 'Perakende', basePrice: 518.0 },
  { symbol: 'BOBET.IS', code: 'BOBET', name: 'Boğaziçi Beton', type: 'HISSE', sector: 'İnşaat', basePrice: 27.5 },
  { symbol: 'BRSAN.IS', code: 'BRSAN', name: 'Borusan Boru', type: 'HISSE', sector: 'Sanayi', basePrice: 412.0 },
  { symbol: 'BRYAT.IS', code: 'BRYAT', name: 'Borusan Yatırım', type: 'HISSE', sector: 'Holding', basePrice: 1940.0 },
  { symbol: 'BTCIM.IS', code: 'BTCIM', name: 'Batıçim', type: 'HISSE', sector: 'Çimento', basePrice: 142.0 },
  { symbol: 'CANTE.IS', code: 'CANTE', name: 'Çan2 Termik', type: 'HISSE', sector: 'Enerji', basePrice: 1.85 },
  { symbol: 'CCOLA.IS', code: 'CCOLA', name: 'Coca-Cola İçecek', type: 'HISSE', sector: 'İçecek', basePrice: 58.4 },
  { symbol: 'CIMSA.IS', code: 'CIMSA', name: 'Çimsa', type: 'HISSE', sector: 'Çimento', basePrice: 44.2 },
  { symbol: 'CWENE.IS', code: 'CWENE', name: 'CW Enerji', type: 'HISSE', sector: 'Yenilenebilir Enerji', basePrice: 24.6 },
  { symbol: 'DOAS.IS', code: 'DOAS', name: 'Doğuş Otomotiv', type: 'HISSE', sector: 'Otomotiv', basePrice: 208.0 },
  { symbol: 'DOHOL.IS', code: 'DOHOL', name: 'Doğan Holding', type: 'HISSE', sector: 'Holding', basePrice: 14.8 },
  { symbol: 'ECILC.IS', code: 'ECILC', name: 'Eczacıbaşı İlaç', type: 'HISSE', sector: 'Sağlık', basePrice: 46.5 },
  { symbol: 'ECZYT.IS', code: 'ECZYT', name: 'Eczacıbaşı Yatırım', type: 'HISSE', sector: 'Holding', basePrice: 205.0 },
  { symbol: 'EGEEN.IS', code: 'EGEEN', name: 'Ege Endüstri', type: 'HISSE', sector: 'Otomotiv', basePrice: 10450.0 },
  { symbol: 'EKGYO.IS', code: 'EKGYO', name: 'Emlak Konut GYO', type: 'HISSE', sector: 'GYO', basePrice: 12.6 },
  { symbol: 'ENERY.IS', code: 'ENERY', name: 'Enerya Enerji', type: 'HISSE', sector: 'Enerji', basePrice: 196.0 },
  { symbol: 'ENJSA.IS', code: 'ENJSA', name: 'Enerjisa Enerji', type: 'HISSE', sector: 'Enerji', basePrice: 59.8 },
  { symbol: 'ENKAI.IS', code: 'ENKAI', name: 'Enka İnşaat', type: 'HISSE', sector: 'İnşaat', basePrice: 49.8 },
  { symbol: 'EREGL.IS', code: 'EREGL', name: 'Ereğli Demir Çelik', type: 'HISSE', sector: 'Metal', basePrice: 24.1 },
  { symbol: 'EUPWR.IS', code: 'EUPWR', name: 'Europower Enerji', type: 'HISSE', sector: 'Enerji', basePrice: 37.5 },
  { symbol: 'EUREN.IS', code: 'EUREN', name: 'Europen Endüstri', type: 'HISSE', sector: 'Cam / Sanayi', basePrice: 14.2 },
  { symbol: 'FENER.IS', code: 'FENER', name: 'Fenerbahçe Futbol', type: 'HISSE', sector: 'Spor', basePrice: 112.0 },
  { symbol: 'FROTO.IS', code: 'FROTO', name: 'Ford Otosan', type: 'HISSE', sector: 'Otomotiv', basePrice: 965.0 },
  { symbol: 'GARAN.IS', code: 'GARAN', name: 'Garanti BBVA', type: 'HISSE', sector: 'Bankacılık', basePrice: 124.8 },
  { symbol: 'GENIL.IS', code: 'GENIL', name: 'Gen İlaç', type: 'HISSE', sector: 'Sağlık', basePrice: 94.5 },
  { symbol: 'GESAN.IS', code: 'GESAN', name: 'Girişim Elektrik', type: 'HISSE', sector: 'Enerji', basePrice: 51.2 },
  { symbol: 'GLYHO.IS', code: 'GLYHO', name: 'Global Yatırım Holding', type: 'HISSE', sector: 'Holding', basePrice: 16.4 },
  { symbol: 'GOLTS.IS', code: 'GOLTS', name: 'Göltaş Çimento', type: 'HISSE', sector: 'Çimento', basePrice: 385.0 },
  { symbol: 'GSRAY.IS', code: 'GSRAY', name: 'Galatasaray Sportif', type: 'HISSE', sector: 'Spor', basePrice: 2.15 },
  { symbol: 'GUBRF.IS', code: 'GUBRF', name: 'Gübre Fabrikaları', type: 'HISSE', sector: 'Kimya', basePrice: 248.0 },
  { symbol: 'GWIND.IS', code: 'GWIND', name: 'Galata Wind Enerji', type: 'HISSE', sector: 'Yenilenebilir Enerji', basePrice: 31.2 },
  { symbol: 'HALKB.IS', code: 'HALKB', name: 'Halkbank', type: 'HISSE', sector: 'Bankacılık', basePrice: 17.9 },
  { symbol: 'HEKTS.IS', code: 'HEKTS', name: 'Hektaş', type: 'HISSE', sector: 'Tarım / Kimya', basePrice: 3.92 },
  { symbol: 'IPEKE.IS', code: 'IPEKE', name: 'İpek Doğal Enerji', type: 'HISSE', sector: 'Madencilik', basePrice: 44.6 },
  { symbol: 'ISCTR.IS', code: 'ISCTR', name: 'İş Bankası (C)', type: 'HISSE', sector: 'Bankacılık', basePrice: 13.95 },
  { symbol: 'ISGYO.IS', code: 'ISGYO', name: 'İş GYO', type: 'HISSE', sector: 'GYO', basePrice: 18.4 },
  { symbol: 'ISMEN.IS', code: 'ISMEN', name: 'İş Yatırım Menkul', type: 'HISSE', sector: 'Aracı Kurum', basePrice: 41.2 },
  { symbol: 'IZENR.IS', code: 'IZENR', name: 'İzdemir Enerji', type: 'HISSE', sector: 'Enerji', basePrice: 22.8 },
  { symbol: 'KARSN.IS', code: 'KARSN', name: 'Karsan Otomotiv', type: 'HISSE', sector: 'Otomotiv', basePrice: 13.5 },
  { symbol: 'KAYSE.IS', code: 'KAYSE', name: 'Kayseri Şeker', type: 'HISSE', sector: 'Gıda', basePrice: 23.4 },
  { symbol: 'KCAER.IS', code: 'KCAER', name: 'Kocaer Çelik', type: 'HISSE', sector: 'Metal', basePrice: 48.2 },
  { symbol: 'KCHOL.IS', code: 'KCHOL', name: 'Koç Holding', type: 'HISSE', sector: 'Holding', basePrice: 189.2 },
  { symbol: 'KLSER.IS', code: 'KLSER', name: 'Kaleseramik', type: 'HISSE', sector: 'Seramik', basePrice: 38.9 },
  { symbol: 'KMPUR.IS', code: 'KMPUR', name: 'Kimteks Poliüretan', type: 'HISSE', sector: 'Kimya', basePrice: 28.4 },
  { symbol: 'KONTR.IS', code: 'KONTR', name: 'Kontrolmatik', type: 'HISSE', sector: 'Teknoloji', basePrice: 46.8 },
  { symbol: 'KONYA.IS', code: 'KONYA', name: 'Konya Çimento', type: 'HISSE', sector: 'Çimento', basePrice: 7450.0 },
  { symbol: 'KORDS.IS', code: 'KORDS', name: 'Kordsa Teknik Tekstil', type: 'HISSE', sector: 'Sanayi', basePrice: 79.5 },
  { symbol: 'KOZAA.IS', code: 'KOZAA', name: 'Koza Anadolu Metal', type: 'HISSE', sector: 'Madencilik', basePrice: 68.4 },
  { symbol: 'KOZAL.IS', code: 'KOZAL', name: 'Koza Altın', type: 'HISSE', sector: 'Madencilik', basePrice: 22.4 },
  { symbol: 'KRDMD.IS', code: 'KRDMD', name: 'Kardemir (D)', type: 'HISSE', sector: 'Metal', basePrice: 27.6 },
  { symbol: 'KTLEV.IS', code: 'KTLEV', name: 'Katılımevim', type: 'HISSE', sector: 'Finans', basePrice: 54.2 },
  { symbol: 'LMKDC.IS', code: 'LMKDC', name: 'Limak Doğu Anadolu Çimento', type: 'HISSE', sector: 'Çimento', basePrice: 26.8 },
  { symbol: 'MAVI.IS', code: 'MAVI', name: 'Mavi Giyim', type: 'HISSE', sector: 'Perakende', basePrice: 86.5 },
  { symbol: 'MGROS.IS', code: 'MGROS', name: 'Migros', type: 'HISSE', sector: 'Perakende', basePrice: 542.0 },
  { symbol: 'MIATK.IS', code: 'MIATK', name: 'Mia Teknoloji', type: 'HISSE', sector: 'Yazılım', basePrice: 42.1 },
  { symbol: 'MPARK.IS', code: 'MPARK', name: 'MLP Sağlık (Medical Park)', type: 'HISSE', sector: 'Sağlık', basePrice: 365.0 },
  { symbol: 'NUHCM.IS', code: 'NUHCM', name: 'Nuh Çimento', type: 'HISSE', sector: 'Çimento', basePrice: 282.0 },
  { symbol: 'ODAS.IS', code: 'ODAS', name: 'Odaş Elektrik', type: 'HISSE', sector: 'Enerji', basePrice: 6.45 },
  { symbol: 'OTKAR.IS', code: 'OTKAR', name: 'Otokar', type: 'HISSE', sector: 'Otomotiv / Savunma', basePrice: 495.0 },
  { symbol: 'OYAKC.IS', code: 'OYAKC', name: 'Oyak Çimento', type: 'HISSE', sector: 'Çimento', basePrice: 19.8 },
  { symbol: 'PASEU.IS', code: 'PASEU', name: 'Pasifik Eurasia Lojistik', type: 'HISSE', sector: 'Lojistik', basePrice: 64.5 },
  { symbol: 'PETKM.IS', code: 'PETKM', name: 'Petkim', type: 'HISSE', sector: 'Petrokimya', basePrice: 18.65 },
  { symbol: 'PGSUS.IS', code: 'PGSUS', name: 'Pegasus', type: 'HISSE', sector: 'Ulaştırma', basePrice: 231.4 },
  { symbol: 'QUAGR.IS', code: 'QUAGR', name: 'QUA Granite', type: 'HISSE', sector: 'Seramik', basePrice: 3.85 },
  { symbol: 'REEDR.IS', code: 'REEDR', name: 'Reeder Teknoloji', type: 'HISSE', sector: 'Teknoloji', basePrice: 17.8 },
  { symbol: 'RGYAS.IS', code: 'RGYAS', name: 'Rönesans GYO', type: 'HISSE', sector: 'GYO', basePrice: 118.0 },
  { symbol: 'RYGYO.IS', code: 'RYGYO', name: 'Reysaş GYO', type: 'HISSE', sector: 'GYO', basePrice: 14.9 },
  { symbol: 'SAHOL.IS', code: 'SAHOL', name: 'Sabancı Holding', type: 'HISSE', sector: 'Holding', basePrice: 96.4 },
  { symbol: 'SASA.IS', code: 'SASA', name: 'SASA Polyester', type: 'HISSE', sector: 'Kimya', basePrice: 4.18 },
  { symbol: 'SDTTR.IS', code: 'SDTTR', name: 'SDT Uzay ve Savunma', type: 'HISSE', sector: 'Savunma', basePrice: 245.0 },
  { symbol: 'SELEC.IS', code: 'SELEC', name: 'Selçuk Ecza Deposu', type: 'HISSE', sector: 'Sağlık', basePrice: 66.2 },
  { symbol: 'SISE.IS', code: 'SISE', name: 'Şişecam', type: 'HISSE', sector: 'Cam / Sanayi', basePrice: 41.3 },
  { symbol: 'SKBNK.IS', code: 'SKBNK', name: 'Şekerbank', type: 'HISSE', sector: 'Bankacılık', basePrice: 4.82 },
  { symbol: 'SMRTG.IS', code: 'SMRTG', name: 'Smart Güneş', type: 'HISSE', sector: 'Yenilenebilir Enerji', basePrice: 39.4 },
  { symbol: 'SOKM.IS', code: 'SOKM', name: 'Şok Marketler', type: 'HISSE', sector: 'Perakende', basePrice: 44.6 },
  { symbol: 'TABGD.IS', code: 'TABGD', name: 'TAB Gıda', type: 'HISSE', sector: 'Gıda', basePrice: 158.0 },
  { symbol: 'TAVHL.IS', code: 'TAVHL', name: 'TAV Havalimanları', type: 'HISSE', sector: 'Ulaştırma', basePrice: 268.0 },
  { symbol: 'TCELL.IS', code: 'TCELL', name: 'Turkcell', type: 'HISSE', sector: 'Telekom', basePrice: 98.7 },
  { symbol: 'THYAO.IS', code: 'THYAO', name: 'Türk Hava Yolları', type: 'HISSE', sector: 'Ulaştırma', basePrice: 294.5 },
  { symbol: 'TKFEN.IS', code: 'TKFEN', name: 'Tekfen Holding', type: 'HISSE', sector: 'Holding', basePrice: 68.4 },
  { symbol: 'TMSN.IS', code: 'TMSN', name: 'Tümosan Motor', type: 'HISSE', sector: 'Otomotiv / Savunma', basePrice: 124.0 },
  { symbol: 'TOASO.IS', code: 'TOASO', name: 'Tofaş Oto', type: 'HISSE', sector: 'Otomotiv', basePrice: 214.5 },
  { symbol: 'TRGYO.IS', code: 'TRGYO', name: 'Torunlar GYO', type: 'HISSE', sector: 'GYO', basePrice: 58.2 },
  { symbol: 'TSKB.IS', code: 'TSKB', name: 'TSKB', type: 'HISSE', sector: 'Bankacılık', basePrice: 12.8 },
  { symbol: 'TTKOM.IS', code: 'TTKOM', name: 'Türk Telekom', type: 'HISSE', sector: 'Telekom', basePrice: 47.9 },
  { symbol: 'TTRAK.IS', code: 'TTRAK', name: 'Türk Traktör', type: 'HISSE', sector: 'Otomotiv', basePrice: 735.0 },
  { symbol: 'TUKAS.IS', code: 'TUKAS', name: 'Tukaş Gıda', type: 'HISSE', sector: 'Gıda', basePrice: 7.45 },
  { symbol: 'TUPRS.IS', code: 'TUPRS', name: 'Tüpraş', type: 'HISSE', sector: 'Enerji', basePrice: 152.6 },
  { symbol: 'TURSG.IS', code: 'TURSG', name: 'Türkiye Sigorta', type: 'HISSE', sector: 'Sigorta', basePrice: 14.6 },
  { symbol: 'ULKER.IS', code: 'ULKER', name: 'Ülker Bisküvi', type: 'HISSE', sector: 'Gıda', basePrice: 128.4 },
  { symbol: 'VAKBN.IS', code: 'VAKBN', name: 'VakıfBank', type: 'HISSE', sector: 'Bankacılık', basePrice: 23.6 },
  { symbol: 'VESBE.IS', code: 'VESBE', name: 'Vestel Beyaz Eşya', type: 'HISSE', sector: 'Dayanıklı Tüketim', basePrice: 18.2 },
  { symbol: 'VESTL.IS', code: 'VESTL', name: 'Vestel Elektronik', type: 'HISSE', sector: 'Elektronik', basePrice: 68.5 },
  { symbol: 'YEOTK.IS', code: 'YEOTK', name: 'Yeo Teknoloji', type: 'HISSE', sector: 'Enerji / Teknoloji', basePrice: 188.0 },
  { symbol: 'YKBNK.IS', code: 'YKBNK', name: 'Yapı Kredi', type: 'HISSE', sector: 'Bankacılık', basePrice: 30.8 },
  { symbol: 'YYLGD.IS', code: 'YYLGD', name: 'Yayla Agro Gıda', type: 'HISSE', sector: 'Gıda', basePrice: 11.2 },
  { symbol: 'ZOREN.IS', code: 'ZOREN', name: 'Zorlu Enerji', type: 'HISSE', sector: 'Enerji', basePrice: 4.62 },

  // BIST Borsa Yatırım Fonları (BYF)
  { symbol: 'ZPX30.IS', code: 'ZPX30', name: 'Ziraat Portföy BIST 30 BYF', type: 'FON', sector: 'Hisse Fonu (BYF)', basePrice: 134.5 },
  { symbol: 'Z30EA.IS', code: 'Z30EA', name: 'Ziraat BIST 30 Eşit Ağırlık BYF', type: 'FON', sector: 'Hisse Fonu (BYF)', basePrice: 82.4 },
  { symbol: 'GLDTR.IS', code: 'GLDTR', name: 'QNB Finans Portföy Altın BYF', type: 'FON', sector: 'Altın Fonu (BYF)', basePrice: 286.0 },
  { symbol: 'GMSTR.IS', code: 'GMSTR', name: 'QNB Finans Portföy Gümüş BYF', type: 'FON', sector: 'Emtia Fonu (BYF)', basePrice: 194.2 },
  { symbol: 'ZGOLD.IS', code: 'ZGOLD', name: 'Ziraat Portföy Altın Katılım BYF', type: 'FON', sector: 'Altın Fonu (BYF)', basePrice: 312.5 },
  { symbol: 'USDTR.IS', code: 'USDTR', name: 'QNB Finans Dolar BYF', type: 'FON', sector: 'Döviz Fonu (BYF)', basePrice: 354.0 },
  { symbol: 'APX30.IS', code: 'APX30', name: 'Ak Portföy BIST 30 BYF', type: 'FON', sector: 'Hisse Fonu (BYF)', basePrice: 118.6 },
  { symbol: 'ZTL20.IS', code: 'ZTL20', name: 'Ziraat Portföy BIST Likit Banka BYF', type: 'FON', sector: 'Banka Fonu (BYF)', basePrice: 74.2 },
];

interface YahooChartResponse {
  chart?: {
    result?: Array<{
      meta?: {
        regularMarketPrice?: number;
        chartPreviousClose?: number;
      };
      timestamp?: number[];
      indicators?: {
        quote?: Array<{
          open?: Array<number | null>;
          high?: Array<number | null>;
          low?: Array<number | null>;
          close?: Array<number | null>;
          volume?: Array<number | null>;
        }>;
      };
    }>;
  };
}

function seededRng(seedStr: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let s = (h >>> 0) % 2147483647 || 12345;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function generateMockBistCandles(instrument: BistInstrument, count = 60): {
  candles: Candle[];
  prevClose: number;
} {
  const rng = seededRng(`${instrument.symbol}_${new Date().toISOString().slice(0, 10)}`);
  const nowSec = Math.floor(Date.now() / 1000);
  const candles: Candle[] = [];
  let price = instrument.basePrice * (0.94 + rng() * 0.08);

  const isHotCandidate = rng() > 0.78;

  for (let i = count - 1; i >= 0; i--) {
    const time = nowSec - i * 3600;
    const vol = price * 0.012;
    const drift = isHotCandidate && i < 6 ? vol * 0.95 : (rng() - 0.49) * vol;
    const open = price;
    const close = Math.max(0.5, open + drift);
    const high = Math.max(open, close) + rng() * vol * 0.5;
    const low = Math.max(0.5, Math.min(open, close) - rng() * vol * 0.4);
    const baseVol = instrument.type === 'HISSE' ? 2_500_000 : 350_000;
    const volSpike = isHotCandidate && i < 4 ? 2.4 + rng() * 1.4 : 0.7 + rng() * 0.8;

    candles.push({
      time,
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      volume: Math.round(baseVol * volSpike),
    });
    price = close;
  }

  const prevCloseIdx = Math.max(0, candles.length - 10);
  return {
    candles,
    prevClose: candles[prevCloseIdx].close,
  };
}

export interface BistFetchedSeries {
  instrument: BistInstrument;
  candles: Candle[];
  prevClose: number;
  currentPrice: number;
  isLive: boolean;
}

export async function fetchBistInstrumentData(
  instrument: BistInstrument
): Promise<BistFetchedSeries> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    instrument.symbol
  )}?interval=1h&range=1mo`;

  try {
    let data: YahooChartResponse;
    if (window.electronMarketApi?.fetchJson) {
      data = (await window.electronMarketApi.fetchJson(url)) as YahooChartResponse;
    } else {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 3500);
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        data = (await res.json()) as YahooChartResponse;
      } finally {
        window.clearTimeout(timeout);
      }
    }

    const result = data.chart?.result?.[0];
    const timestamps = result?.timestamp ?? [];
    const quote = result?.indicators?.quote?.[0];
    if (!quote || timestamps.length < 20) {
      throw new Error('Insufficient Yahoo BIST data');
    }

    const candles: Candle[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const o = quote.open?.[i];
      const h = quote.high?.[i];
      const l = quote.low?.[i];
      const c = quote.close?.[i];
      if (o == null || h == null || l == null || c == null) continue;
      candles.push({
        time: timestamps[i],
        open: Number(o.toFixed(2)),
        high: Number(h.toFixed(2)),
        low: Number(l.toFixed(2)),
        close: Number(c.toFixed(2)),
        volume: Math.round(quote.volume?.[i] ?? 100_000),
      });
    }

    if (candles.length < 20) throw new Error('Too few candles');

    const currentPrice =
      result?.meta?.regularMarketPrice ?? candles[candles.length - 1].close;
    const prevClose =
      result?.meta?.chartPreviousClose ?? candles[Math.max(0, candles.length - 10)].close;

    return {
      instrument,
      candles,
      prevClose,
      currentPrice: Number(currentPrice.toFixed(2)),
      isLive: true,
    };
  } catch {
    const mock = generateMockBistCandles(instrument);
    return {
      instrument,
      candles: mock.candles,
      prevClose: mock.prevClose,
      currentPrice: mock.candles[mock.candles.length - 1].close,
      isLive: false,
    };
  }
}

export function getAllBistInstruments(): BistInstrument[] {
  const seen = new Set<string>();
  const merged: BistInstrument[] = [];
  for (const item of [...BIST_UNIVERSE, ...EXTRA_BIST_INSTRUMENTS]) {
    if (!seen.has(item.code)) {
      seen.add(item.code);
      merged.push(item);
    }
  }
  return merged;
}

interface TefasFundRow {
  FONKODU?: string;
  FONUNVAN?: string;
  FONTURACIKLAMA?: string;
  GETIRI1A?: number | null;
  GETIRI3A?: number | null;
  GETIRI6A?: number | null;
  GETIRI1Y?: number | null;
}

export async function fetchTefasFundsScan(): Promise<BistScanResult[]> {
  const url = 'https://www.tefas.gov.tr/api/DB/BindComparisonFundReturns';
  const body = 'calismatipi=2&fontip=YAT&sfontur=&kurucukod=&fongrup=&fonturkod=&fonunvantip=&bastarih=&bittarih=&islemdurum=1';

  try {
    let payload: { data?: TefasFundRow[] } | null = null;

    if (window.electronMarketApi?.fetchJson) {
      payload = (await window.electronMarketApi.fetchJson(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
          Referer: 'https://www.tefas.gov.tr/FonKarsilastirma.aspx',
        },
        body,
      })) as { data?: TefasFundRow[] };
    } else if (Capacitor.isNativePlatform()) {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        },
        body,
      });
      if (res.ok) {
        payload = (await res.json()) as { data?: TefasFundRow[] };
      }
    }

    const rows = payload?.data ?? [];
    if (rows.length > 0) {
      return rows
        .filter((r) => r.FONKODU && r.FONUNVAN)
        .map((r) => {
          const code = String(r.FONKODU).trim();
          const m1 = Number(r.GETIRI1A ?? 0);
          const m3 = Number(r.GETIRI3A ?? 0);
          const y1 = Number(r.GETIRI1Y ?? 0);
          // Momentum score based on 1M & 3M TEFAS return acceleration
          const score = Math.max(
            0,
            Math.min(100, Math.round(35 + m1 * 2.5 + (m3 > 0 ? Math.min(25, m3 * 0.6) : 0)))
          );
          const signalLabel =
            score >= 72
              ? 'TAVAN ADAYI (+%10)'
              : score >= 55
                ? 'GÜÇLÜ MOMENTUM'
                : score >= 38
                  ? 'İZLEMEDE'
                  : 'ZAYIF';

          return {
            symbol: `TEFAS:${code}`,
            code,
            name: String(r.FONUNVAN).trim(),
            type: 'FON',
            sector: String(r.FONTURACIKLAMA || 'TEFAS Fonu'),
            currentPrice: 1,
            prevClose: 1,
            tavanPrice: 1.1,
            stopLossPrice: 0.96,
            stopLossPct: 4.0,
            dailyChangePct: Number((m1 / 21).toFixed(2)),
            distanceToTavanPct: 10,
            rvol: 1.0,
            rsi14: Math.min(82, Math.max(30, 50 + m1 * 1.4)),
            breakoutScore: score,
            signalLabel,
            reasons: [
              `1A Getiri: %${m1.toFixed(1)}`,
              `3A: %${m3.toFixed(1)}`,
              `1Y: %${y1.toFixed(1)}`,
            ],
            isLive: true,
          };
        });
    }
  } catch {
    // fall back to curated TEFAS catalog
  }

  // Fallback TEFAS catalog
  return TEFAS_POPULAR_FUNDS.map((f) => {
    const score = Math.max(
      0,
      Math.min(100, Math.round(38 + f.baseMonthlyReturn * 2.4 + f.baseDailyReturn * 4))
    );
    const signalLabel =
      score >= 72
        ? 'TAVAN ADAYI (+%10)'
        : score >= 55
          ? 'GÜÇLÜ MOMENTUM'
          : score >= 38
            ? 'İZLEMEDE'
            : 'ZAYIF';

    return {
      symbol: `TEFAS:${f.code}`,
      code: f.code,
      name: f.name,
      type: 'FON',
      sector: `TEFAS • ${f.category}`,
      currentPrice: 1,
      prevClose: 1,
      tavanPrice: 1.1,
      stopLossPrice: 0.96,
      stopLossPct: 4.0,
      dailyChangePct: f.baseDailyReturn,
      distanceToTavanPct: 10,
      rvol: 1.4,
      rsi14: Math.min(78, 50 + f.baseMonthlyReturn * 1.5),
      breakoutScore: score,
      signalLabel,
      reasons: [`1A Tahmini: +%${f.baseMonthlyReturn.toFixed(1)}`, f.category],
      isLive: false,
    };
  });
}
