import axios from "axios";

const serverAxios = axios.create({
  timeout: 30000,
});

export default serverAxios;
