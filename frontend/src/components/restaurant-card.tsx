// RESTAURANT CARD
// TODO: Create a reusable restaurant list/card component.
// Display the restaurant information needed by the UI.
// Keep API calls out of this component.
<<<<<<< HEAD
import { ReactNode} from "react";
import { StyleSheet, View , Text, Image} from "react-native";
import Ionicons from '@expo/vector-icons/Ionicons';
import rating from "./google-rating";


interface restCardProps{
  name: ReactNode;
  hours: ReactNode;
  number: ReactNode;
  address: ReactNode
  value: number;
=======
import { ReactNode } from "react";
import { StyleSheet, View , Text, Image} from "react-native";


interface restCardProps{
  children: ReactNode;
>>>>>>> 95f979c (added returant card)
}

const defaultImg = require('@/assets/images/dinnerplateandfork.jpg')


  

export default function ResturantCard({ children}: restCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.restName}> {children} </Text>
      <Text style={styles.restHours}> {children} </Text>
      <Image
        source={{uri: defaultImg}}
        style={styles.restImage}
      />
      <Text style={styles.restNumber}> {children} </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 6,
    elevation: 3,
    backgroundColor: "#fff",
    shadowOffset: { width: 1, height: 1 },
    shadowColor: "#333",
    shadowOpacity: 0.3,
    shadowRadius: 2,
    marginHorizontal: 4,
    marginVertical: 6,
  },
  restName: {
    fontSize: 24,
    fontStyle: 'normal',
    fontWeight: 'bold',
    color: '#000000',
    marginHorizontal: 18,
    marginVertical: 10,
  },
  restHours: {
    fontSize: 18,
    fontStyle: 'normal',
<<<<<<< HEAD
    color: '#28a6d8b9',
=======
    color: '#ffffff10',
>>>>>>> 95f979c (added returant card)
    marginHorizontal: 14,
    marginVertical: 6,
  },
  restImage: {
    height: 220,
<<<<<<< HEAD
    width: 220,
    borderRadius: 200,
    resizeMode: 'center'
  },
  restNumber: {
    color: 'rgba(19, 235, 206, 0.95)'
  },

  restAddress: {
    fontSize: 18,
    fontStyle: 'normal',
    color: '#28a6d8b9',
    marginHorizontal: 14,
    marginVertical: 6,
=======
    width: "60%",
    borderRadius: 8,
    resizeMode: "stretch"
  },
  restNumber: {
    color: 'rgba(19, 235, 206, 0.95)'
  }
});
