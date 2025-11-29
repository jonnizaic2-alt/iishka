import React, { useState } from 'react';
import { View, Button, Image, Text, TouchableOpacity, ActivityIndicator, StyleSheet } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export default function App(){
  const [photo, setPhoto] = useState(null);
  const [resultUrl, setResultUrl] = useState(null);
  const [loading, setLoading] = useState(false);

  async function pickImage(){
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return alert('Требуются права на доступ к фотографиям');
    const res = await ImagePicker.launchImageLibraryAsync({ quality: 0.8, base64: false });
    if (!res.cancelled) setPhoto(res.uri);
  }

  async function uploadAndProcess(mode){
    if (!photo) return alert('Сначала выберите фото');
    setLoading(true);
    const form = new FormData();
    const response = await fetch(photo);
    const blob = await response.blob();
    form.append('photo', blob, 'photo.jpg');
    form.append('mode', mode);

    try {
      // Вставь сюда URL твоего backend (Replit)
      const BACKEND = 'https://your-replit-url.repl.co/process';
      const r = await fetch(BACKEND, { method: 'POST', body: form });
      const j = await r.json();
      if (j.url) setResultUrl(j.url);
      else if (j.result) setResultUrl(j.result);
      else setResultUrl(JSON.stringify(j));
    } catch (e) {
      alert('Ошибка сервера: ' + e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>PhotoAI — Обработка фото</Text>
      <Button title="Выбрать фото" onPress={pickImage} />
      {photo && <Image source={{ uri: photo }} style={styles.image} />}

      <View style={styles.row}>
        <TouchableOpacity style={styles.btn} onPress={() => uploadAndProcess('swap')}><Text>Замена лица</Text></TouchableOpacity>
        <TouchableOpacity style={styles.btn} onPress={() => uploadAndProcess('inpaint')}><Text>Удалить объект / Inpaint</Text></TouchableOpacity>
        <TouchableOpacity style={styles.btn} onPress={() => uploadAndProcess('restore')}><Text>Восстановление / Апскейл</Text></TouchableOpacity>
      </View>

      {loading && <ActivityIndicator size="large" />}
      {resultUrl && <Image source={{ uri: resultUrl }} style={styles.image} />}

      <Text style={styles.hint}>Примечание: функции требуют запущенного backend и доступа к моделям.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex:1, padding:20, alignItems:'center', justifyContent:'center' },
  title: { fontSize:20, marginBottom:10 },
  image: { width:300, height:300, marginTop:10, borderRadius:8 },
  row: { flexDirection:'row', marginTop:12 },
  btn: { marginHorizontal:8, padding:10, borderWidth:1, borderRadius:8 },
  hint: { marginTop:12, fontSize:12, color:'#666' }
});
