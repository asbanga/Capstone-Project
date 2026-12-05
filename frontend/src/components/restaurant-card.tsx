/**
 * Restaurant Card
 *
 * Reusable component for displaying basic restaurant information,
 * including name, rating, hours, address, and phone number.
 *
 * Uses a default restaurant image and the google-rating utility
 * to display the supplied rating value.
 *
 * Restaurant data is provided through component props.
 * This component handles presentation only and makes no API requests.
 */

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
}

const defaultImg = require('@/assets/images/dinnerplateandfork.jpg')

export default function ResturantCard({ name,hours,number,address,value}: restCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.restName}> {name} </Text>
      <Text>{rating(value)}</Text>
      <Text style={styles.restHours}> {hours} </Text>
      <Text style={styles.restAddress}>
        {address}
      </Text>
      <Image
        source={defaultImg}
        style={styles.restImage}
      />
      <Text style={styles.restNumber}> {number} </Text>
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
    color: '#28a6d8b9',
    marginHorizontal: 14,
    marginVertical: 6,
  },
  restImage: {
    height: 220,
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
  }
});
