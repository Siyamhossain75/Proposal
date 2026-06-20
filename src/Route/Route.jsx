import { createBrowserRouter } from "react-router"
import MainLayout from "../Layout/MainLayout";
import { Children } from "react";
import Home from "../Components/Home/Home";
const router = createBrowserRouter ([
    {
        path:"/",
        element:<MainLayout></MainLayout>,
        errorElement:<Error></Error>,
        Children: [
            {path : "/" ,
            element: <Home></Home>
            }

        ]
    },
]);
export default router;
