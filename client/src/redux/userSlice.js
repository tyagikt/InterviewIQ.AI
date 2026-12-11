import { createSlice } from "@reduxjs/toolkit";

const userSlice = createSlice({
  name: "user",
  initialState: {
    userData: null,
    authLoading: true,
  },
  reducers: {
    setUserData: (state, action) => {
      state.userData = action.payload;
      state.authLoading = false;
    },
    setAuthLoading: (state, action) => {
      state.authLoading = action.payload;
    },
    logoutUser: (state) => {
      state.userData = null;
      state.authLoading = false;
    },
  },
});

export const { setUserData, setAuthLoading, logoutUser } = userSlice.actions;

export default userSlice.reducer;
