/**
 * Única fronteira Uniwind da aplicação.
 *
 * Componentes que usam `className` devem importar daqui. Componentes que usam
 * somente `style` podem importar diretamente de `react-native`. As entradas
 * abaixo já são wrappers oficiais do Uniwind e não podem receber outro
 * `withUniwind`, especialmente quando `style` é um callback de Pressable.
 *
 * Uniwind 1.3 publica essas entradas nativas sem declarações TypeScript; os
 * casts preservam a API oficial do React Native sem alterar o runtime Metro.
 */
import type {
  ActivityIndicator as RNActivityIndicator,
  FlatList as RNFlatList,
  Modal as RNModal,
  Pressable as RNPressable,
  ScrollView as RNScrollView,
  Text as RNText,
  TextInput as RNTextInput,
  View as RNView,
} from "react-native";

export const ActivityIndicator = require("uniwind/components/ActivityIndicator").ActivityIndicator as typeof RNActivityIndicator;
export const FlatList = require("uniwind/components/FlatList").FlatList as typeof RNFlatList;
export const Modal = require("uniwind/components/Modal").Modal as typeof RNModal;
export const Pressable = require("uniwind/components/Pressable").Pressable as typeof RNPressable;
export const ScrollView = require("uniwind/components/ScrollView").ScrollView as typeof RNScrollView;
export const Text = require("uniwind/components/Text").Text as typeof RNText;
export const TextInput = require("uniwind/components/TextInput").TextInput as typeof RNTextInput;
export const View = require("uniwind/components/View").View as typeof RNView;
