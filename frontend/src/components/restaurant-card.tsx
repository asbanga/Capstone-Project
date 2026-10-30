// RESTAURANT CARD
// TODO: Create a reusable restaurant list/card component.
// Display the restaurant information needed by the UI.
// Keep API calls out of this component.
import { ReactNode } from "react";
import { StyleSheet, View , Text, Image} from "react-native";


interface restCardProps{
  children: ReactNode;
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
    color: '#ffffff10',
    marginHorizontal: 14,
    marginVertical: 6,
  },
  restImage: {
    height: 220,
    width: "60%",
    borderRadius: 8,
    resizeMode: "stretch"
  },
  restNumber: {
    color: 'rgba(19, 235, 206, 0.95)'
  }
});
